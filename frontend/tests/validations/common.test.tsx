import { zodResolver } from "@hookform/resolvers/zod";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { emailSchema, nonEmptyStringSchema } from "@/validations/common";

const contactSchema = z.object({
  name: nonEmptyStringSchema,
  email: emailSchema,
});

type ContactFormValues = z.infer<typeof contactSchema>;

function TestContactForm({ onSubmit }: { onSubmit: (values: ContactFormValues) => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <label htmlFor="contact-name">Name</label>
      <input id="contact-name" {...register("name")} />
      {errors.name && <p role="alert">{errors.name.message}</p>}

      <label htmlFor="contact-email">Email</label>
      <input id="contact-email" {...register("email")} />
      {errors.email && <p role="alert">{errors.email.message}</p>}

      <button type="submit">Submit</button>
    </form>
  );
}

describe("Shared Zod validation schemas (Zod v4)", () => {
  it("trims valid values and rejects empty or whitespace-only strings", () => {
    expect(nonEmptyStringSchema.parse("  Colombo Food Bank  ")).toBe("Colombo Food Bank");

    const emptyResult = nonEmptyStringSchema.safeParse("   ");
    expect(emptyResult.success).toBe(false);
    if (!emptyResult.success) {
      expect(emptyResult.error.issues[0]?.message).toBe("This field is required");
    }

    expect(nonEmptyStringSchema.safeParse(null).success).toBe(false);
  });

  it("trims surrounding spaces before validating emails and rejects malformed addresses", () => {
    expect(emailSchema.parse("  coordinator@equimeal.org  ")).toBe("coordinator@equimeal.org");

    for (const invalid of ["", "   ", "not-an-email", "missing@domain", "@example.com"]) {
      const result = emailSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe("Please enter a valid email address");
      }
    }

    expect(emailSchema.safeParse(12345).success).toBe(false);
  });

  it("integrates with React Hook Form via @hookform/resolvers zodResolver", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TestContactForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Submit" }));
    expect(await screen.findByText("This field is required")).toBeInTheDocument();
    expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Name"), "  Nimal Perera  ");
    await user.type(screen.getByLabelText("Email"), "  nimal@example.org  ");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({
      name: "Nimal Perera",
      email: "nimal@example.org",
    });
  });

  it("rejects oversized constrained collections before parsing elements (GHSA-mrhx-c7xc-m3w5)", () => {
    let elementValidations = 0;
    const boundedItemsSchema = z
      .array(
        z.string().refine(() => {
          elementValidations += 1;
          return true;
        })
      )
      .max(5);

    const oversizedInput = new Array<string>(5000).fill("rice-pack");
    const result = boundedItemsSchema.safeParse(oversizedInput);

    expect(result.success).toBe(false);
    expect(elementValidations).toBe(0);
    if (!result.success) {
      expect(result.error.issues[0]?.code).toBe("too_big");
    }
  });
});
