export interface UserSummary {
  id: number;
  fullName: string;
  email: string;
  role: 'CUSTOMER' | 'AGENT';
  dateOfBirth: string;
  phone: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: UserSummary;
}

export interface MyPolicy {
  policyNumber: string;
  policyName: string;
  policyType: 'TERM' | 'HEALTH' | 'SAVINGS' | 'LIFE' | 'MOTOR' | 'TRAVEL';
  termMonths: number;
  termLabel: string;
  startDate: string;
  maturityDate: string;
  premiumFrequency: 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY';
  premiumAmount: number;
  sumInsured: number;
  totalPremiumPayable: number;
  status: 'ACTIVE' | 'FULLY_PAID' | 'MATURED' | 'LAPSED' | 'CANCELLED';
}

export interface AvailableProduct {
  productCode: string;
  policyName: string;
  policyType: string;
  termMonths: number;
  termLabel: string;
  sumInsured: number;
  premiumFrequency: string;
  premiumAmount: number;
  description: string;
  minEntryAge: number;
  maxEntryAge: number;
}

export interface DashboardSummary {
  activePolicies: number;
  totalSumInsured: number;
  totalPremiumPaid: number;
  totalPremiumRemaining: number;
  overdueInstallments: number;
  nextDue: {
    policyNumber: string;
    dueDate: string;
    amountDue: number;
  } | null;
}

export interface PolicyInstallmentDetail {
  installmentId: number;
  installmentNumber: number;
  billingPeriod?: string;
  dueDate: string;
  gracePeriodEndDate: string;
  scheduledAmount: number;
  penaltyAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  paymentStatus: 'PENDING' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE';
  effectiveStatus: 'PENDING' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE';
  payable: boolean;
  penaltyIfPaidToday: number;
}

export interface PolicyDetail {
  policyNumber: string;
  policyName: string;
  policyType: string;
  customerName: string;
  customerEmail: string;
  customerDateOfBirth: string;
  startDate: string;
  maturityDate: string;
  premiumFrequency: string;
  premiumAmount: number;
  sumInsured: number;
  totalPremiumPayable: number;
  totalPaid: number;
  totalRemaining: number;
  status: string;
  installments: PolicyInstallmentDetail[];
}

export interface RegistrationPreview {
  customerFullName: string;
  customerEmail: string;
  customerDateOfBirth: string;
  customerPhone: string;
  productCode: string;
  policyName: string;
  policyType: string;
  termMonths: number;
  termLabel: string;
  premiumFrequency: string;
  premiumAmount: number;
  sumInsured: number;
  minEntryAge: number;
  maxEntryAge: number;
  startDate: string;
  maturityDate: string;
  totalPremiumPayable: number;
  installmentCount: number;
  schedulePreview: Array<{
    installmentNumber: number;
    dueDate: string;
    gracePeriodEndDate: string;
    scheduledAmount: number;
  }>;
  eligibility: {
    isEligible: boolean;
    message: string;
    calculatedAge: number;
  };
}

export interface PolicyRegistrationResponse {
  policyNumber: string;
  policyName: string;
  startDate: string;
  maturityDate: string;
  totalPremiumPayable: number;
  installmentCount: number;
  message: string;
}

export interface PaymentExecutionResponse {
  policyNumber: string;
  policyStatus: string;
  totalPaidInTransaction: number;
  results: Array<{
    installmentId: number;
    installmentNumber: number;
    transactionReference: string;
    amountPaid: number;
    penaltyPortion: number;
    remainingOutstanding: number;
    paymentStatus: string;
  }>;
  transactionReferences: string[];
  message: string;
}

export interface PaymentHistoryItem {
  paymentId: number;
  transactionReference: string;
  installmentNumber: number;
  paymentDate: string;
  amountPaid: number;
  penaltyAmount: number;
  paymentMethod: string;
  createdAt: string;
}

export interface PolicySearchResultItem {
  policyNumber: string;
  customerName: string;
  dateOfBirth: string;
  policyName: string;
  policyType: string;
  startDate: string;
  maturityDate: string;
  totalPremiumPayable: number;
  status: string;
  totalPremiumPaid: number;
  remainingPremium: number;
}

export interface PolicySearchResponse {
  content: PolicySearchResultItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  statusSummary: Record<string, number>;
  message: string;
}

export interface RecommendationItem {
  recommendationItemId: number;
  productCode: string;
  policyName: string;
  policyType: string;
  termMonths: number;
  termLabel: string;
  premiumFrequency: string;
  premiumAmount: number;
  sumInsured: number;
  rankOrder: number;
  recommendationReason: string;
  suitability: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface RecommendationResponse {
  requestId: number | null;
  source: 'AI' | 'FALLBACK';
  calculatedAge: number;
  requestedAt: string;
  recommendations: RecommendationItem[];
  message: string;
  modelName?: string;
}

// ============================================================================
// FE-1: Claims Management Types
// ============================================================================

export type ClaimStatus = 'APPROVED' | 'REJECTED' | 'PENDING_DOCUMENTS' | 'PENDING_REVIEW';
export type DocumentStatus = 'AVAILABLE' | 'NOT_AVAILABLE';

export interface ClaimAssessmentDetail {
  assessmentId?: number;
  premiumCompliance: 'COMPLIANT' | 'NON_COMPLIANT';
  policyValidity: 'VALID' | 'INVALID';
  documentVerified: boolean;
  amountValid?: boolean;
  aiSummary?: string;
  modelName?: string;
  modelVersion?: string;
  aiSource: 'AI' | 'FALLBACK';
  assessedAt?: string;
  reasons?: string[];
}

export interface ClaimDecisionDetail {
  decisionId?: number;
  finalStatus: 'APPROVED' | 'REJECTED';
  decisionReasons: string;
  processingUserId: string;
  decisionTimestamp: string;
}

export interface ClaimSubmissionRequest {
  policyNumber: string;
  claimDate: string;
  claimAmount: number;
  description: string;
  supportingDocumentsAvailable: boolean;
}

export interface ClaimSummaryItem {
  claimId: number;
  claimNumber: string;
  policyNumber: string;
  policyName: string;
  customerId?: number;
  customerName?: string;
  claimDate: string;
  claimAmount: number;
  documentStatus: DocumentStatus;
  claimStatus: ClaimStatus;
  submittedAt: string;
  aiSummary?: string;
  aiSource?: 'AI' | 'FALLBACK';
  decisionReasons?: string;
}

export interface ClaimDetailResponse {
  claimId: number;
  claimNumber: string;
  policyNumber: string;
  policyName: string;
  policyType?: string;
  customerId?: number;
  customerName?: string;
  customerEmail?: string;
  claimDate: string;
  claimAmount: number;
  sumInsured?: number;
  startDate?: string;
  maturityDate?: string;
  description: string;
  documentStatus: DocumentStatus;
  claimStatus: ClaimStatus;
  submittedAt: string;
  assessment?: ClaimAssessmentDetail | null;
  decision?: ClaimDecisionDetail | null;
  reasons?: string[];
}

export interface ClaimSubmissionResponse {
  claimId: number;
  claimNumber: string;
  policyNumber: string;
  policyName: string;
  claimDate: string;
  claimAmount: number;
  claimStatus: ClaimStatus;
  documentStatus: DocumentStatus;
  submittedAt: string;
  assessment: ClaimAssessmentDetail;
  decision?: ClaimDecisionDetail | null;
  reasons?: string[];
  message?: string;
}

export interface ClaimDecisionRequest {
  finalStatus: 'APPROVED' | 'REJECTED';
  decisionReasons: string;
}

export interface ClaimDecisionResponse {
  claimNumber: string;
  finalStatus: 'APPROVED' | 'REJECTED';
  decisionReasons: string;
  processingUserId: string;
  decisionTimestamp: string;
  message: string;
}
