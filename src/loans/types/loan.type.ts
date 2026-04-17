export type LoanStatus = 'pending' | 'active';

export interface Applicant {
  name: string;
  email: string;
  telephone: string;
  totalLoan: string;
}

export interface LoanRecord {
  id: string;
  amount: string;
  maturityDate: string;
  status: LoanStatus;
  applicant: Applicant;
  createdAt: string;
}
