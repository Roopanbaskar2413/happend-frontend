import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ExternalLink from "./ExternalLink.jsx";

describe("ExternalLink", () => {
  it("renders a safe link that opens in a new tab", () => {
    render(
      <ExternalLink href="https://www.booking.com/x" className="book">
        Book
      </ExternalLink>
    );
    const link = screen.getByRole("link", { name: "Book" });
    expect(link).toHaveAttribute("href", "https://www.booking.com/x");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveClass("book");
  });

  it.each(["javascript:alert(1)", "data:text/html,hi", "", undefined])("renders nothing for %s", (href) => {
    const { container } = render(<ExternalLink href={href}>Book</ExternalLink>);
    expect(container).toBeEmptyDOMElement();
  });
});
