import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Hero from "../components/landing/Hero.jsx";
import * as Auth from "../context/AuthContext";

jest.mock("../context/AuthContext");

describe("Hero Component", () => {
  test("renders Credora workspace preview", () => {
    Auth.useAuth.mockReturnValue({ isAuthenticated: false });

    render(
      <MemoryRouter>
        <Hero />
      </MemoryRouter>
    );

    const preview = screen.getByRole("region", { name: /credora workspace preview/i });
    expect(preview).toBeInTheDocument();
  });

  test("renders 'Get Started' when NOT authenticated", () => {
    Auth.useAuth.mockReturnValue({ isAuthenticated: false });

    render(
      <MemoryRouter>
        <Hero />
      </MemoryRouter>
    );

    const signupButton = screen.getByRole("link", { name: /get started/i });
    expect(signupButton).toBeInTheDocument();
    expect(signupButton).toHaveAttribute("href", "/signup");
  });

  test("renders 'Go to Dashboard' when authenticated", () => {
    Auth.useAuth.mockReturnValue({ isAuthenticated: true });

    render(
      <MemoryRouter>
        <Hero />
      </MemoryRouter>
    );

    const dashboardButton = screen.getByRole("link", { name: /go to dashboard/i });
    expect(dashboardButton).toBeInTheDocument();
    expect(dashboardButton).toHaveAttribute("href", "/dashboard");
  });
});
