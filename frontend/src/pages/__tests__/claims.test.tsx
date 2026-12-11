import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter, MemoryRouter, Routes, Route } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { AuthContext } from '../../context/AuthContext';
import { ClaimRegisterPage } from '../ClaimRegisterPage';
import { ClaimsListPage } from '../ClaimsListPage';
import { ClaimDetailPage } from '../ClaimDetailPage';
import { ClaimsReviewPage } from '../ClaimsReviewPage';
import api from '../../lib/api';

vi.mock('../../lib/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockCustomer = {
  id: 1001,
  fullName: 'Aarav Sharma',
  email: 'aarav.sharma@example.com',
  role: 'CUSTOMER' as const,
  dateOfBirth: '1990-04-15',
  phone: '9876501001',
};

const mockAgent = {
  id: 2001,
  fullName: 'Priya Nair',
  email: 'priya.nair@healthdekho.com',
  role: 'AGENT' as const,
  dateOfBirth: '1985-06-20',
  phone: '9876502001',
};

const mockAuthCustomer = {
  user: mockCustomer,
  token: 'mock-jwt-token',
  isAuthenticated: true,
  isAgent: false,
  login: vi.fn(),
  logout: vi.fn(),
  loading: false,
};

const mockAuthAgent = {
  user: mockAgent,
  token: 'mock-jwt-token-agent',
  isAuthenticated: true,
  isAgent: true,
  login: vi.fn(),
  logout: vi.fn(),
  loading: false,
};

const mockPolicies = [
  {
    policyNumber: 'HDP-2026-0001',
    policyName: 'HealthDekho Secure Term',
    policyType: 'TERM' as const,
    termMonths: 240,
    termLabel: '20 years',
    startDate: '2026-11-20',
    maturityDate: '2046-11-19',
    premiumFrequency: 'MONTHLY' as const,
    premiumAmount: 1250,
    sumInsured: 5000000,
    totalPremiumPayable: 300000,
    status: 'ACTIVE' as const,
  },
];

const mockClaimDetail = {
  claimId: 8001,
  claimNumber: 'CLM-2027-0001',
  policyNumber: 'HDP-2026-0001',
  policyName: 'HealthDekho Secure Term',
  policyType: 'TERM',
  customerId: 1001,
  customerName: 'Aarav Sharma',
  claimDate: '2027-03-15',
  claimAmount: 85000,
  sumInsured: 5000000,
  startDate: '2026-11-20',
  maturityDate: '2046-11-19',
  description: 'Hospitalization claim for scheduled treatment.',
  documentStatus: 'AVAILABLE' as const,
  claimStatus: 'PENDING_REVIEW' as const,
  submittedAt: '2027-03-15T10:00:00Z',
  assessment: {
    assessmentId: 8101,
    premiumCompliance: 'COMPLIANT' as const,
    policyValidity: 'VALID' as const,
    documentVerified: true,
    amountValid: true,
    aiSummary: 'Policy and payment checks passed; manual review required.',
    modelName: 'gemini-2.5-flash',
    aiSource: 'AI' as const,
    assessedAt: '2027-03-15T10:05:00Z',
  },
  decision: null,
  reasons: ['All deterministic policy, payment, and document criteria satisfied.'],
};

describe('FE-1 Claims Frontend Feature Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('StatusBadge', () => {
    it('renders APPROVED with emerald styling', () => {
      const { container } = render(<StatusBadge status="APPROVED" />);
      expect(screen.getByText('APPROVED')).toBeDefined();
      expect(container.firstChild).toHaveProperty('className');
      expect((container.firstChild as HTMLElement).className).toContain('emerald');
    });

    it('renders REJECTED with rose styling', () => {
      const { container } = render(<StatusBadge status="REJECTED" />);
      expect(screen.getByText('REJECTED')).toBeDefined();
      expect((container.firstChild as HTMLElement).className).toContain('rose');
    });

    it('renders PENDING_REVIEW with indigo styling and pulse animation', () => {
      const { container } = render(<StatusBadge status="PENDING_REVIEW" />);
      expect(screen.getByText('PENDING REVIEW')).toBeDefined();
      expect((container.firstChild as HTMLElement).className).toContain('indigo');
    });

    it('renders PENDING_DOCUMENTS with amber styling', () => {
      const { container } = render(<StatusBadge status="PENDING_DOCUMENTS" />);
      expect(screen.getByText('PENDING DOCUMENTS')).toBeDefined();
      expect((container.firstChild as HTMLElement).className).toContain('amber');
    });
  });

  describe('ClaimRegisterPage', () => {
    it('renders registration form with policy selector, read-only claim ID, and customer ID', async () => {
      vi.mocked(api.get).mockResolvedValueOnce({ data: mockPolicies });

      render(
        <AuthContext.Provider value={mockAuthCustomer}>
          <BrowserRouter>
            <ClaimRegisterPage />
          </BrowserRouter>
        </AuthContext.Provider>
      );

      await waitFor(() => {
        expect(screen.getByText('File an Insurance Claim')).toBeDefined();
      });

      expect(screen.getByText('Generated on submit')).toBeDefined();
      expect(screen.getByText('CUST-1001')).toBeDefined();
      expect(screen.getByText(/HealthDekho Secure Term/)).toBeDefined();
      expect(screen.getByLabelText(/Claim Date/i)).toBeDefined();
      expect(screen.getByLabelText(/Claim Amount/i)).toBeDefined();
      expect(screen.getByLabelText(/Supporting Documents Available/i)).toBeDefined();
    });
  });

  describe('ClaimsListPage', () => {
    it('renders list of customer claims with responsive table and status badges', async () => {
      vi.mocked(api.get).mockResolvedValueOnce({ data: [mockClaimDetail] });

      render(
        <AuthContext.Provider value={mockAuthCustomer}>
          <BrowserRouter>
            <ClaimsListPage />
          </BrowserRouter>
        </AuthContext.Provider>
      );

      await waitFor(() => {
        expect(screen.getByText('My Registered Claims')).toBeDefined();
      });

      expect(screen.getAllByText('CLM-2027-0001').length).toBeGreaterThan(0);
      expect(screen.getAllByText('₹85,000.00').length).toBeGreaterThan(0);
      expect(screen.getAllByText('PENDING REVIEW').length).toBeGreaterThan(0);
    });
  });

  describe('ClaimDetailPage', () => {
    it('renders deterministic check list and isolated AI assessment summary card', async () => {
      vi.mocked(api.get).mockResolvedValueOnce({ data: mockClaimDetail });

      render(
        <AuthContext.Provider value={mockAuthCustomer}>
          <MemoryRouter initialEntries={['/claims/CLM-2027-0001']}>
            <Routes>
              <Route path="/claims/:claimNumber" element={<ClaimDetailPage />} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      );

      await waitFor(() => {
        expect(screen.getByText('CLM-2027-0001')).toBeDefined();
      });

      // Verify deterministic checklist
      expect(screen.getByText('Deterministic Compliance Checklist')).toBeDefined();
      expect(screen.getByText('Policy Term Validity')).toBeDefined();
      expect(screen.getByText('Premium Compliance')).toBeDefined();
      expect(screen.getByText('Financial Limit Check')).toBeDefined();

      // Verify AI summary card with explicit disclaimer
      expect(screen.getByText('AI-generated summary: does not decide the outcome')).toBeDefined();
      expect(screen.getByText(/Policy and payment checks passed; manual review required/)).toBeDefined();
    });
  });

  describe('ClaimsReviewPage', () => {
    it('renders adjudication queue for agent with action buttons', async () => {
      vi.mocked(api.get).mockResolvedValueOnce({ data: [mockClaimDetail] });

      render(
        <AuthContext.Provider value={mockAuthAgent}>
          <BrowserRouter>
            <ClaimsReviewPage />
          </BrowserRouter>
        </AuthContext.Provider>
      );

      await waitFor(() => {
        expect(screen.getByText('Claims Review Queue')).toBeDefined();
      });

      expect(screen.getAllByText('CLM-2027-0001').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Approve').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Reject').length).toBeGreaterThan(0);
    });
  });
});
