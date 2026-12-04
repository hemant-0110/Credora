import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Header from "../components/landing/Header.jsx";
import * as Auth from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";

jest.mock("../context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

test("Header shows Credora brand and Login + Get Started links when logged out", () => {
  Auth.useAuth.mockReturnValue({
    isAuthenticated: false,
    user: null,
    login: jest.fn(),
    logout: jest.fn(),
  });

  render(
    <ThemeProvider>
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    </ThemeProvider>
  );

  expect(screen.getByText(/credora/i)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /login/i })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /get started/i })).toBeInTheDocument();
});
