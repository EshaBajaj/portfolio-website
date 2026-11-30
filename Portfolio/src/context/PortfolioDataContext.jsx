import { createContext, useContext } from "react";

export const PortfolioDataContext = createContext(null);

export function usePortfolioData() {
  const context = useContext(PortfolioDataContext);
  if (!context) {
    throw new Error("usePortfolioData must be used within PortfolioDataProvider");
  }
  return context;
}
