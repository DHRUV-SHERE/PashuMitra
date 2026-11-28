import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import StarRating from "./StarRating.jsx";

describe("StarRating", () => {
  it("read-only: exposes an accessible label with one decimal and renders no buttons", () => {
    render(<StarRating value={3.456} label="Doctor rating" />);
    expect(screen.getByRole("img", { name: "Doctor rating: 3.5 out of 5" })).toBeInTheDocument();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });

  it("read-only: defaults to 0.0", () => {
    render(<StarRating />);
    expect(screen.getByRole("img", { name: "Rating: 0.0 out of 5" })).toBeInTheDocument();
  });

  it("read-only: partial fill width follows the value", () => {
    const { container } = render(<StarRating value={2.5} />);
    const fills = [...container.querySelectorAll("span.overflow-hidden")].map((el) => el.style.width);
    expect(fills).toEqual(["100%", "100%", "50%", "0%", "0%"]);
  });

  it("interactive: renders 5 radios and reports the clicked value", () => {
    const onChange = vi.fn();
    render(<StarRating value={2} onChange={onChange} />);
    expect(screen.getByRole("radiogroup", { name: "Rating" })).toBeInTheDocument();
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(5);
    expect(radios[1]).toHaveAttribute("aria-checked", "true");
    expect(radios[0]).toHaveAttribute("aria-checked", "false");
    fireEvent.click(screen.getByRole("radio", { name: "4 stars" }));
    expect(onChange).toHaveBeenCalledWith(4);
    expect(screen.getByRole("radio", { name: "1 star" })).toBeInTheDocument();
  });

  it("interactive: hovering previews the fill", () => {
    const { container } = render(<StarRating value={1} onChange={() => {}} />);
    fireEvent.mouseEnter(screen.getByRole("radio", { name: "3 stars" }));
    const fills = [...container.querySelectorAll("span.overflow-hidden")].map((el) => el.style.width);
    expect(fills).toEqual(["100%", "100%", "100%", "0%", "0%"]);
    fireEvent.mouseLeave(screen.getByRole("radio", { name: "3 stars" }));
    const after = [...container.querySelectorAll("span.overflow-hidden")].map((el) => el.style.width);
    expect(after).toEqual(["100%", "0%", "0%", "0%", "0%"]);
  });
});
