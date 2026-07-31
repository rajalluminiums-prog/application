/**
 * Navigation parameter types for type-safe navigation.
 */
export type CRMStackParamList = {
  CRMDashboard: undefined;
  CustomerList: undefined;
  CustomerDetails: { customerId: string };
  WorkList: undefined;
  WorkBuilder: { customerId?: string; workId?: string };
  WorkDetails: { workId: string };
};

export type MainTabParamList = {
  CRM: undefined;
  Gallery: undefined;
  Pricing: undefined;
};
