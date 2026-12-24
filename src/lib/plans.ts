export const FREE_PROBLEM_LIMIT = 200;

export const PLANS = {
  oa: {
    name: "OA Premium", amount: 449900, days: 365,
    features: ["Every OA problem beyond the free first 200", "Company-wise filters on all of them", "Editorials for premium problems"],
  },
  projects: {
    name: "Dev Projects", amount: 550000, days: 365,
    features: ["Full build guides for every project", "Source code downloads", "New projects added during your year"],
  },
} as const;
export type PlanId = keyof typeof PLANS;
export const isPlan = (p: string): p is PlanId => Object.hasOwn(PLANS, p);
export const rupees = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN");
