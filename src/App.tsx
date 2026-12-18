/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AuthView } from './components/AuthView';
import { CreateProposalWorkspace } from './components/CreateProposalWorkspace';
import { DashboardView } from './components/DashboardView';
import { LandingPage } from './components/LandingPage';
import { MyProposalsView } from './components/MyProposalsView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { SidebarLayout, type WorkspaceSection } from './components/SidebarLayout';
import { TemplatesView } from './components/TemplatesView';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { api, ApiError, setAuthToken } from './lib/api';
import type {
  ProposalRecord,
  ProposalTemplateId,
  UserProfile,
} from './types/proposal';

type AppRoute = 'landing' | 'login' | 'register' | 'workspace';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [loadingProposals, setLoadingProposals] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('dashboard');
  const [editingProposal, setEditingProposal] = useState<ProposalRecord | null>(null);
  const [templateOverride, setTemplateOverride] = useState<
    ProposalTemplateId | undefined
  >(undefined);
  const [demoLoading, setDemoLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (type: 'success' | 'error' | 'info', message: string) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    api
      .health()
      .then((res) => setGeminiConfigured(res.geminiConfigured))
      .catch(() => setGeminiConfigured(false));
  }, []);

  const fetchProposals = useCallback(async () => {
    setLoadingProposals(true);
    try {
      const res = await api.listProposals();
      setProposals(res.proposals);
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to load proposals.',
      );
    } finally {
      setLoadingProposals(false);
    }
  }, [notify]);

  const handleAuthenticated = useCallback(
    async (token: string, profile: UserProfile) => {
      setAuthToken(token);
      setUser(profile);
      setRoute('workspace');
      setActiveSection('dashboard');
      await fetchProposals();
    },
    [fetchProposals],
  );

  const handleDemoLogin = useCallback(async () => {
    setDemoLoading(true);
    try {
      const res = await api.loginDemo();
      await handleAuthenticated(res.token, res.user);
      notify('success', 'Signed into Demo Workspace (Elena Vance).');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'Unable to start demo workspace.',
      );
    } finally {
      setDemoLoading(false);
    }
  }, [handleAuthenticated, notify]);

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
    setProposals([]);
    setEditingProposal(null);
    setRoute('landing');
    notify('info', 'You have been signed out.');
  }

  function handleCreateNew(withTemplate?: ProposalTemplateId) {
    setEditingProposal(null);
    setTemplateOverride(withTemplate);
    setActiveSection('create');
  }

  function handleEditProposal(proposal: ProposalRecord) {
    setEditingProposal(proposal);
    setTemplateOverride(undefined);
    setActiveSection('create');
  }

  function handleProposalSaved(saved: ProposalRecord, isNew: boolean) {
    setProposals((prev) => {
      if (isNew) return [saved, ...prev];
      return prev.map((p) => (p.proposalId === saved.proposalId ? saved : p));
    });
    setEditingProposal(saved);
  }

  async function handleDeleteProposal(proposalId: string) {
    try {
      await api.deleteProposal(proposalId);
      setProposals((prev) => prev.filter((p) => p.proposalId !== proposalId));
      if (editingProposal?.proposalId === proposalId) {
        setEditingProposal(null);
      }
      notify('success', 'Proposal deleted.');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'Could not delete proposal.',
      );
    }
  }

  async function handleSetDefaultTemplate(templateId: ProposalTemplateId) {
    if (!user) return;
    try {
      const res = await api.updateProfile({
        name: user.name,
        email: user.email,
        profession: user.profession,
        skills: user.skills,
        experience: user.experience,
        portfolioUrl: user.portfolioUrl,
        contactInfo: user.contactInfo,
        defaultTemplate: templateId,
      });
      setUser(res.user);
      notify('success', 'Default proposal template updated.');
    } catch (err) {
      notify(
        'error',
        err instanceof ApiError ? err.message : 'Could not save default template.',
      );
    }
  }

  return (
    <>
      {route === 'landing' && (
        <LandingPage
          onGetStarted={() => setRoute('register')}
          onLoginClick={() => setRoute('login')}
          onDemoLogin={handleDemoLogin}
          demoLoading={demoLoading}
        />
      )}

      {(route === 'login' || route === 'register') && (
        <AuthView
          key={route}
          initialMode={route}
          onBack={() => setRoute('landing')}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {route === 'workspace' && user && (
        <SidebarLayout
          user={user}
          activeSection={activeSection}
          onNavigate={(section) => setActiveSection(section)}
          onCreateNew={() => handleCreateNew()}
          onLogout={handleLogout}
        >
          {activeSection === 'dashboard' && (
            <DashboardView
              user={user}
              proposals={proposals}
              loading={loadingProposals}
              onCreateNew={() => handleCreateNew()}
              onOpenProposal={handleEditProposal}
              onViewAllProposals={() => setActiveSection('proposals')}
              onOpenTemplates={() => setActiveSection('templates')}
              onNotify={notify}
            />
          )}

          {activeSection === 'create' && (
            <CreateProposalWorkspace
              key={editingProposal?.proposalId || `new_${templateOverride || 'default'}`}
              user={user}
              editingProposal={editingProposal}
              initialTemplate={templateOverride}
              geminiConfigured={geminiConfigured}
              onSaved={handleProposalSaved}
              onCancelEdit={() => handleCreateNew()}
              onNotify={notify}
            />
          )}

          {activeSection === 'proposals' && (
            <MyProposalsView
              user={user}
              proposals={proposals}
              loading={loadingProposals}
              onCreateNew={() => handleCreateNew()}
              onEditProposal={handleEditProposal}
              onDeleteProposal={handleDeleteProposal}
              onNotify={notify}
            />
          )}

          {activeSection === 'templates' && (
            <TemplatesView
              user={user}
              onUseTemplate={(tplId) => handleCreateNew(tplId)}
              onSetDefaultTemplate={handleSetDefaultTemplate}
            />
          )}

          {activeSection === 'profile' && (
            <ProfileView
              user={user}
              onUserUpdated={setUser}
              onNotify={notify}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              user={user}
              geminiConfigured={geminiConfigured}
              onUserUpdated={setUser}
              onNotify={notify}
            />
          )}
        </SidebarLayout>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
