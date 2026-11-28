import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Users } from "lucide-react";
import { Badge, StatCard, Pagination, EmptyState, ErrorState, LoadingState, PageHeader } from "./ui.jsx";

describe("ui components", () => {
  it("StatCard shows title, value and falls back to '-' when value is nullish", () => {
    const { rerender } = render(<StatCard title="Farmers" value={42} icon={Users} hint="all time" />);
    expect(screen.getByText("Farmers")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("all time")).toBeInTheDocument();
    rerender(<StatCard title="Farmers" value={undefined} />);
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("StatCard becomes a button when onClick is given", () => {
    const onClick = vi.fn();
    render(<StatCard title="Pending" value={3} onClick={onClick} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("Badge renders children", () => {
    render(<Badge tone="green">Active</Badge>);
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("PageHeader renders title, description and actions", () => {
    render(<PageHeader title="Users" description="All accounts" actions={<button>Export</button>} />);
    expect(screen.getByRole("heading", { name: "Users" })).toBeInTheDocument();
    expect(screen.getByText("All accounts")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export" })).toBeInTheDocument();
  });

  it("Pagination shows the range and disables Prev/Next at the edges", () => {
    const onPage = vi.fn();
    const { rerender } = render(<Pagination page={1} pages={3} total={40} pageSize={15} onPage={onPage} />);
    expect(screen.getByText("Showing 1-15 of 40")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPage).toHaveBeenCalledWith(2);
    rerender(<Pagination page={3} pages={3} total={40} pageSize={15} onPage={onPage} />);
    expect(screen.getByText("Showing 31-40 of 40")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("Pagination renders nothing for an empty list", () => {
    const { container } = render(<Pagination page={1} pages={1} total={0} pageSize={15} onPage={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("ErrorState is an alert and offers retry only when a handler is given", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<ErrorState message="Boom" onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Boom");
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<ErrorState />);
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong.");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("LoadingState and EmptyState have sensible defaults", () => {
    const { rerender } = render(<LoadingState />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading...");
    rerender(<EmptyState />);
    expect(screen.getByText("Nothing to show.")).toBeInTheDocument();
  });
});
