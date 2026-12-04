import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SignUp from "../pages/Auth/SignUp.jsx";
import * as Auth from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";

jest.mock("../context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

test("SignUp has name, email, password, confirm password, terms and submit button", () => {
  Auth.useAuth.mockReturnValue({
    isAuthenticated: false,
    user: null,
    login: jest.fn(),
    logout: jest.fn(),
  });

  render(
    <ThemeProvider>
      <MemoryRouter>
        <SignUp />
      </MemoryRouter>
    </ThemeProvider>
  );

  expect(screen.getByPlaceholderText(/enter your full name/i)).toBeInTheDocument();
  expect(screen.getByPlaceholderText(/enter your email/i)).toBeInTheDocument();
  expect(screen.getByPlaceholderText(/create a password/i)).toBeInTheDocument();
  expect(screen.getByPlaceholderText(/confirm your password/i)).toBeInTheDocument();
  expect(screen.getByRole("checkbox")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /create account/i })).toBeInTheDocument();
});
