/** A decision as race control words it, in sentence case: "5 SECOND TIME PENALTY" becomes "5 second time penalty". */
export const decisionText = (decision: string) => {
  const lower = decision.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};
