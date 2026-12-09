import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Plus } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";

describe("UI action and form primitives", () => {
  it("renders Button variants and blocks clicks when disabled or loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { rerender } = render(
      <Button variant="destructive" onClick={onClick}>
        Delete
      </Button>
    );
    const btn = screen.getByRole("button", { name: "Delete" });
    expect(btn).toHaveClass("bg-[var(--error)]");

    await user.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button disabled onClick={onClick}>
        Disabled
      </Button>
    );
    expect(screen.getByRole("button", { name: "Disabled" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Disabled" }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button isLoading loadingText="Submitting..." onClick={onClick}>
        Submit
      </Button>
    );
    const loadingBtn = screen.getByRole("button", { name: "Submitting..." });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute("aria-busy", "true");
    await user.click(loadingBtn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("enforces accessible names on IconButton", () => {
    render(
      <IconButton aria-label="Create donation">
        <Plus className="h-4 w-4" aria-hidden="true" />
      </IconButton>
    );
    expect(screen.getByRole("button", { name: "Create donation" })).toBeInTheDocument();
  });

  it("associates FormField label, hint, error, and aria-invalid with Input", () => {
    render(
      <FormField
        id="qty-input"
        label="Quantity"
        required
        hint="Enter weight in kg"
        error="Must be greater than zero"
      >
        <Input defaultValue="0" />
      </FormField>
    );

    const input = screen.getByLabelText(/Quantity/);
    expect(input).toHaveAttribute("id", "qty-input");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", "qty-input-hint qty-input-error");
    expect(screen.getByRole("alert")).toHaveTextContent("Must be greater than zero");
  });

  it("supports Checkbox, RadioGroup, and Switch interactions", async () => {
    const user = userEvent.setup();
    const onCheck = vi.fn();
    const onRadio = vi.fn();
    const onSwitch = vi.fn();

    render(
      <div>
        <label>
          <Checkbox aria-label="Confirm safety" onCheckedChange={onCheck} />
          Safety confirmed
        </label>
        <RadioGroup defaultValue="AMBIENT" onValueChange={onRadio} aria-label="Storage">
          <label>
            <RadioGroupItem value="AMBIENT" />
            Ambient
          </label>
          <label>
            <RadioGroupItem value="FROZEN" />
            Frozen
          </label>
        </RadioGroup>
        <Switch aria-label="Enable notifications" onCheckedChange={onSwitch} />
      </div>
    );

    await user.click(screen.getByRole("checkbox", { name: "Confirm safety" }));
    expect(onCheck).toHaveBeenCalledWith(true);

    await user.click(screen.getByRole("radio", { name: "Frozen" }));
    expect(onRadio).toHaveBeenCalledWith("FROZEN");

    await user.click(screen.getByRole("switch", { name: "Enable notifications" }));
    expect(onSwitch).toHaveBeenCalledWith(true);
  });
});
