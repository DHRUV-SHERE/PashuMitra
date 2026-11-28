import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SignupPage from "./Signup_Farmer";

vi.mock("../../seo/Seo", () => ({ default: () => null }));

describe("Farmer signup confirm password", () => {
  it("blocks submit and does not call the API when passwords differ", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<MemoryRouter><SignupPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: "password123" } });
    const confirm = screen.getByLabelText(/^Confirm password/);
    fireEvent.change(confirm, { target: { value: "different1" } });
    fireEvent.blur(confirm);
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    fireEvent.submit(container.querySelector("form"));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Passwords do not match.");
    vi.unstubAllGlobals();
  });
});
