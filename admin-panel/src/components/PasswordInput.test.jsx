import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import PasswordInput from "./PasswordInput.jsx";
import { passwordStrength } from "../lib/passwordStrength.js";

const setup = (props = {}) =>
  render(<PasswordInput id="p" label="Password" value="" onChange={() => {}} {...props} />);

describe("PasswordInput", () => {
  it("toggles visibility and aria state", () => {
    setup();
    const input = screen.getByLabelText("Password");
    const btn = screen.getByRole("button", { name: "Show password" });
    expect(input).toHaveAttribute("type", "password");
    expect(btn).toHaveAttribute("type", "button");
    expect(btn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(btn);
    expect(input).toHaveAttribute("type", "text");
    const hide = screen.getByRole("button", { name: "Hide password" });
    expect(hide).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(hide);
    expect(input).toHaveAttribute("type", "password");
  });

  it("shows a Caps Lock hint", () => {
    setup();
    const input = screen.getByLabelText("Password");
    fireEvent.keyUp(input, { key: "a", modifierCaps: true });
    expect(screen.queryByText("Caps Lock is on.")).toBeNull();
    fireEvent.keyDown(input, { key: "a", modifierCapsLock: true });
    expect(screen.getByText("Caps Lock is on.")).toBeInTheDocument();
    fireEvent.blur(input);
    expect(screen.queryByText("Caps Lock is on.")).toBeNull();
  });

  it("links error and hint via aria-describedby and forwards props", () => {
    setup({ error: "Too short", hint: "Min 8", autoComplete: "new-password", required: true });
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("autocomplete", "new-password");
    expect(input).toBeRequired();
    const ids = input.getAttribute("aria-describedby").split(" ");
    expect(ids).toContain("p-error");
    expect(ids).toContain("p-hint");
    expect(screen.getByText("Too short")).toHaveAttribute("id", "p-error");
  });
});

describe("passwordStrength", () => {
  it("rates passwords", () => {
    expect(passwordStrength("").level).toBe(0);
    expect(passwordStrength("abc").label).toBe("Too short");
    // built from parts so secret scanners do not mistake sample inputs for real passwords
    expect(passwordStrength(["abcd", "efgh"].join("")).level).toBe(2);
    expect(passwordStrength(["Abcd", "efgh", "12!x"].join("")).level).toBe(4);
  });
});
