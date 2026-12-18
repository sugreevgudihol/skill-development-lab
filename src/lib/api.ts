import type {
  ProposalInput,
  ProposalRecord,
  ProposalSectionKey,
  ProposalSections,
  ProposalStatus,
  ProposalTemplateId,
  UserProfile,
} from '../types/proposal';

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(path, { ...init, headers });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const message =
      typeof data.error === 'string' && data.error
        ? data.error
        : `Request failed with status ${res.status}`;
    const code = typeof data.code === 'string' ? data.code : undefined;
    throw new ApiError(message, res.status, code);
  }

  return data as T;
}

export const api = {
  health(): Promise<{ ok: boolean; geminiConfigured: boolean; storageMode: string }> {
    return request('/api/health');
  },

  register(payload: {
    name: string;
    email: string;
    password: string;
    profession?: string;
    skills?: string;
    experience?: string;
  }): Promise<{ token: string; user: UserProfile }> {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: {
    email: string;
    password: string;
  }): Promise<{ token: string; user: UserProfile }> {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  loginDemo(): Promise<{ token: string; user: UserProfile }> {
    return request('/api/auth/demo', {
      method: 'POST',
    });
  },

  getMe(): Promise<{ user: UserProfile }> {
    return request('/api/auth/me');
  },

  updateProfile(
    payload: Partial<Omit<UserProfile, 'userId' | 'createdAt' | 'updatedAt'>>,
  ): Promise<{ user: UserProfile }> {
    return request('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ ok: boolean }> {
    return request('/api/profile/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  listProposals(): Promise<{ proposals: ProposalRecord[] }> {
    return request('/api/proposals');
  },

  createProposal(
    payload: ProposalInput & {
      proposalContent: ProposalSections;
      selectedTemplate: ProposalTemplateId;
      status: ProposalStatus;
    },
  ): Promise<{ proposal: ProposalRecord }> {
    return request('/api/proposals', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateProposal(
    id: string,
    payload: ProposalInput & {
      proposalContent: ProposalSections;
      selectedTemplate: ProposalTemplateId;
      status: ProposalStatus;
    },
  ): Promise<{ proposal: ProposalRecord }> {
    return request(`/api/proposals/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteProposal(id: string): Promise<{ ok: boolean }> {
    return request(`/api/proposals/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  generateProposal(input: ProposalInput): Promise<{ proposalContent: ProposalSections }> {
    return request('/api/proposals/generate', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  regenerateSection(payload: ProposalInput & {
    sectionKey: ProposalSectionKey;
    currentText: string;
    instruction?: string;
  }): Promise<{ sectionKey: ProposalSectionKey; text: string }> {
    return request('/api/proposals/regenerate-section', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
