import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext.jsx";

// Renders `ui` inside the real AuthProvider and a MemoryRouter. Tests mock
// ../api/auth.js to control who is signed in.
export function renderWithAuth(ui, { route = "/" } = {}) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </AuthProvider>
  );
}
