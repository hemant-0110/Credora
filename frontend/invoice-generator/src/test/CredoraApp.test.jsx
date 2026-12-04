import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import Dashboard from "../pages/Dashboard/Dashboard";
import axiosInstance from "../utils/axiosInstance";

jest.mock("../utils/axiosInstance", () => ({
  get: jest.fn(),
  post: jest.fn(),
}));

const ThemeHarness = () => {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-val">{theme}</span>
      <button onClick={toggleTheme}>Toggle</button>
    </div>
  );
};

test("ThemeProvider toggles light and dark mode and persists to localStorage", () => {
  localStorage.clear();
  render(
    <ThemeProvider>
      <ThemeHarness />
    </ThemeProvider>
  );

  expect(screen.getByTestId("theme-val").textContent).toBe("light");
  fireEvent.click(screen.getByText("Toggle"));
  expect(screen.getByTestId("theme-val").textContent).toBe("dark");
  expect(localStorage.getItem("credora-theme")).toBe("dark");
});

test("Dashboard renders onboarding empty state for new user with no data", async () => {
  axiosInstance.get.mockResolvedValueOnce({
    data: {
      range: "30d",
      currency: "USD",
      hasAnyData: false,
      kpis: {},
      charts: {},
    },
  });

  render(
    <ThemeProvider>
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    </ThemeProvider>
  );

  expect(
    await screen.findByText(/welcome to credora — your workspace is ready/i)
  ).toBeInTheDocument();
});
