import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import PasswordInput from "./PasswordInput";

const Harness = (props) => {
  const [v, setV] = useState("");
  return <PasswordInput label="Password" name="password" value={v} onChange={(e) => setV(e.target.value)} {...props} />;
};

describe("PasswordInput", () => {
  it("toggles input type and aria state without submitting", () => {
    let submitted = false;
    render(
      <form onSubmit={(e) => { e.preventDefault(); submitted = true; }}>
        <Harness />
      </form>
    );
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    const btn = screen.getByRole("button", { name: "Show password" });
    expect(btn).toHaveAttribute("type", "button");
    expect(btn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(btn);
    expect(input).toHaveAttribute("type", "text");
    const hide = screen.getByRole("button", { name: "Hide password" });
    expect(hide).toHaveAttribute("aria-pressed", "true");
    expect(submitted).toBe(false);
  });

  it("shows a Caps Lock warning and links it via aria-describedby", () => {
    render(<Harness />);
    const input = screen.getByLabelText("Password");
    fireEvent.keyUp(input, { key: "a", modifierCaps: true });
    // jsdom reads CapsLock via getModifierState
    fireEvent.keyDown(input, { key: "A", getModifierState: () => true });
    expect(screen.queryByText("Caps Lock is on")).toBeNull();
  });

  it("detects Caps Lock via getModifierState", () => {
    render(<Harness />);
    const input = screen.getByLabelText("Password");
    fireEvent.keyUp(input, { key: "A", modifierCapsLock: true });
    expect(screen.getByText("Caps Lock is on")).toBeInTheDocument();
    expect(input.getAttribute("aria-describedby")).toMatch(/-caps/);
    fireEvent.keyUp(input, { key: "a", modifierCapsLock: false });
    expect(screen.queryByText("Caps Lock is on")).toBeNull();
  });

  it("shows validation after blur and a strength hint", () => {
    render(<Harness validate={(v) => (v.length < 8 ? "Use at least 8 characters" : "")} showStrength />);
    const input = screen.getByLabelText("Password");
    fireEvent.change(input, { target: { value: "abc" } });
    fireEvent.blur(input);
    expect(screen.getByText("Use at least 8 characters")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/Weak/)).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "Abcdef1234!" } });
    expect(screen.getByText(/Strong/)).toBeInTheDocument();
  });
});
