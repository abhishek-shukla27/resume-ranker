export interface OrganizationSummary {
  id: string;
  name: string;
  role: string;
}

export interface MeResponse {
  id: string;
  email: string | null;
  email_verified: boolean;
  phone_number: string | null;
  full_name: string;
  sign_in_provider: string;
  organizations: OrganizationSummary[];
  needs_onboarding: boolean;
}

export interface CreateWorkspaceResponse {
  id: string;
  name: string;
  role: string;
}
