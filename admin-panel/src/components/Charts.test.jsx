import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BarChart } from "./Charts.jsx";

const series = [
  { key: "a", label: "Signups", color: "#2563eb" },
  { key: "b", label: "Completed", color: "#16a34a" },
];
const data = [
  { date: "2030-05-01", a: 3, b: 1 },
  { date: "2030-05-02", a: 0, b: 0 },
  { date: "2030-05-03", a: 5, b: 2 },
];

describe("BarChart", () => {
  it("renders an accessible svg and a legend entry per series", () => {
    render(<BarChart data={data} series={series} title="Signups per day" />);
    expect(screen.getByRole("img", { name: "Signups per day" })).toBeInTheDocument();
    expect(screen.getAllByText("Signups").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Completed").length).toBeGreaterThan(0);
  });

  it("draws a rect only for non-zero values (stack mode: 2 + 0 + 2 bars)", () => {
    const { container } = render(<BarChart data={data} series={series} title="t" />);
    const bars = [...container.querySelectorAll("svg rect")].filter((r) => r.getAttribute("fill") !== "transparent");
    expect(bars).toHaveLength(4);
  });

  it("formats x labels as DD/MM", () => {
    const { container } = render(<BarChart data={data} series={series} title="t" />);
    expect(container.textContent).toContain("01/05");
  });

  it("shows hovered day details in the live region", () => {
    const { container } = render(<BarChart data={data} series={series} title="t" />);
    const groups = [...container.querySelectorAll("svg > g")].filter((g) => g.querySelector("rect"));
    expect(groups).toHaveLength(3);
    fireEvent.mouseEnter(groups[2]);
    expect(container.querySelector("[aria-live]").textContent).toBe("2030-05-03: Signups 5, Completed 2");
    fireEvent.mouseLeave(groups[2]);
    expect(container.querySelector("[aria-live]").textContent).toBe("");
  });

  it("does not crash on empty data", () => {
    expect(() => render(<BarChart data={[]} series={series} title="empty" />)).not.toThrow();
  });
});
