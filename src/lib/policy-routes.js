// Reuse reserved top-level paths; never shadow an existing event slug with a new policy route.
export const POLICY_ROUTES={privacy:'/privasi',terms:'/terma',refund:'/terma/bayaran-balik',contact:'/help'};
export const policyKind=path=>Object.keys(POLICY_ROUTES).find(key=>POLICY_ROUTES[key]===(path.replace(/\/+$/,'')||'/'))||null;
