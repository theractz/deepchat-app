'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Sidebar from './Sidebar';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import Composer from './Composer';
import BillingModal from './BillingModal';
import RedeemModal from './RedeemModal';
import PersonaModal from './PersonaModal';
import SkillsModal from './SkillsModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { apiFetch } from '@/lib/api';
import {
  DEFAULT_MODEL_ID,
  getModel,
  getUpstreamModel,
} from '@/lib/models';
import {
  MAX_MESSAGE_CHARS,
  MAX_SKILLS,
  MAX_STORED_SKILLS,
} from '@/lib/limits';

const EMPTY_BILLING = {
  balance: 0,
  capacity: 0,
  lite: null,
  loaded: false,
  error: false,
};

function makeSkillId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `skill-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadFileReaderScript() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('Pembaca file hanya tersedia di browser.'));
      return;
    }
    if (window.DeepFileReader) {
      resolve(window.DeepFileReader);
      return;
    }

    const existing = document.getElementById('deep-file-reader-script');
    if (existing) {
      const onLoad = () => resolve(window.DeepFileReader);
      const onError = () => reject(new Error('Gagal memuat pembaca file.'));
      existing.addEventListener('load', onLoad, { once: true });
      existing.addEventListener('error', onError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = 'deep-file-reader-script';
    script.src = '/filereader.js';
    script.async = true;
    script.onload = () => {
      if (window.DeepFileReader) resolve(window.DeepFileReader);
      else reject(new Error('Pembaca file tidak tersedia.'));
    };
    script.onerror = () => reject(new Error('Gagal memuat pembaca file. Periksa koneksi.'));
    document.head.appendChild(script);
  });
}

export default function ChatApp() {
  const {
    user,
    ready,
    loggingIn,
    error: authError,
    signIn,
    signOut,
    getIdToken,
  } = useAuth();
  const { toast } = useToast();

  const [modelId, setModelId] = useState(DEFAULT_MODEL_ID);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [attachedFile, setAttachedFile] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [chats, setChats] = useState([]);
  const [chatsLoading, setChatsLoading] = useState(false);
  const [billing, setBilling] = useState(EMPTY_BILLING);
  const [persona, setPersona] = useState('');
  const [skills, setSkills] = useState([]);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [billingOpen, setBillingOpen] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [personaOpen, setPersonaOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [savingPersona, setSavingPersona] = useState(false);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const pendingChatRef = useRef(null);

  const requireToken = useCallback(async () => {
    const token = await getIdToken();
    if (!token) throw new Error('Silakan login terlebih dahulu.');
    return token;
  }, [getIdToken]);

  const refreshAuthToken = useCallback(async () => {
    const token = await getIdToken(true);
    return token;
  }, [getIdToken]);

  const refreshBilling = useCallback(async () => {
    if (!user) {
      setBilling(EMPTY_BILLING);
      return;
    }
    try {
      const token = await getIdToken();
      if (!token) return;
      const data = await apiFetch('/api/billing/me', { token, getToken: refreshAuthToken });
      setBilling({
        balance: Number(data.balance) || 0,
        capacity: Number(data.capacity) || 0,
        lite: data.lite || null,
        audioCost: data.audio_cost,
        loaded: true,
        error: false,
      });
    } catch {
      setBilling((prev) => ({ ...prev, loaded: true, error: true }));
    }
  }, [user, getIdToken, refreshAuthToken]);

  const loadChats = useCallback(async () => {
    if (!user) {
      setChats([]);
      setChatsLoading(false);
      return;
    }
    setChatsLoading(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const data = await apiFetch('/api/chats', { token, getToken: refreshAuthToken });
      setChats(Array.isArray(data.chats) ? data.chats : []);
    } catch {
      setChats([]);
    } finally {
      setChatsLoading(false);
    }
  }, [user, getIdToken, refreshAuthToken]);

  const loadSettings = useCallback(async () => {
    if (!user) {
      setPersona('');
      setSkills([]);
      return;
    }
    try {
      const token = await getIdToken();
      if (!token) return;
      const data = await apiFetch('/api/settings', { token, getToken: refreshAuthToken });
      setPersona(typeof data.persona === 'string' ? data.persona : '');
      setSkills(Array.isArray(data.skills) ? data.skills : []);
    } catch {
      // keep defaults; the user can retry via the settings modal
    }
  }, [user, getIdToken, refreshAuthToken]);

  const openChat = useCallback(
    async (chatId) => {
      if (!user) return;
      setSidebarOpen(false);
      setCurrentChatId(chatId);
      setMessages([]);
      setIsTyping(false);
      try {
        const token = await getIdToken();
        if (!token) return;
        const data = await apiFetch(`/api/chats/${encodeURIComponent(chatId)}`, {
          token,
          getToken: refreshAuthToken,
        });
        const chat = data.chat;
        if (!chat) throw new Error('Chat tidak ditemukan.');
        setMessages(
          (chat.messages || []).map((message) => ({
            id: message.id,
            role: message.role,
            content: message.content,
            modelId: message.model_id,
            fileName: message.file_name,
          }))
        );
        if (chat.model_id && getUpstreamModel(chat.model_id)) {
          setModelId(chat.model_id);
        }
      } catch (error) {
        setCurrentChatId(null);
        setMessages([]);
        if (error.status === 404) {
          window.history.replaceState(null, '', '/chat');
          toast('Chat tidak ditemukan. Mungkin sudah dihapus.', 'error');
        } else {
          toast(error.message || 'Gagal memuat chat.', 'error');
        }
      }
    },
    [user, getIdToken, refreshAuthToken, toast]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const chatParam = params.get('chat');
    if (chatParam) pendingChatRef.current = chatParam;

    const modelParam = params.get('model');
    const stored = window.localStorage.getItem('deepchat:model');
    if (modelParam && getUpstreamModel(modelParam)) {
      setModelId(modelParam);
    } else if (stored && getUpstreamModel(stored)) {
      setModelId(stored);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem('deepchat:model', modelId);
  }, [modelId]);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      setChats([]);
      setChatsLoading(false);
      setMessages([]);
      setCurrentChatId(null);
      setBilling(EMPTY_BILLING);
      setPersona('');
      setSkills([]);
      return;
    }
    loadChats();
    refreshBilling();
    loadSettings();
  }, [ready, user, loadChats, refreshBilling, loadSettings]);

  useEffect(() => {
    if (!ready || !user || !pendingChatRef.current) return;
    const chatId = pendingChatRef.current;
    pendingChatRef.current = null;
    openChat(chatId);
  }, [ready, user, openChat]);

  const handleLogin = useCallback(async () => {
    try {
      await signIn();
    } catch (error) {
      if (
        error?.code !== 'auth/popup-closed-by-user' &&
        error?.code !== 'auth/cancelled-popup-request'
      ) {
        toast('Login gagal. Coba lagi.', 'error');
      }
    }
  }, [signIn, toast]);

  const handleLogout = useCallback(async () => {
    try {
      await signOut();
      toast('Kamu sudah logout.', 'info');
    } catch {
      toast('Gagal logout. Coba lagi.', 'error');
    }
  }, [signOut, toast]);

  const handleNewChat = useCallback(() => {
    if (isTyping) {
      toast('Tunggu balasan selesai dulu.', 'info');
      return;
    }
    setMessages([]);
    setCurrentChatId(null);
    setInput('');
    setAttachedFile(null);
    setSidebarOpen(false);
    window.history.replaceState(null, '', '/chat');
  }, [isTyping, toast]);

  const handleFile = useCallback(
    async (file) => {
      if (!file) return;
      if (!user) {
        toast('Login dulu untuk mengunggah file.', 'info');
        return;
      }

      setAttachedFile({
        name: file.name,
        size: file.size,
        loading: true,
        status: 'Membaca file...',
        kind: null,
        text: '',
        truncated: false,
      });

      try {
        const reader = await loadFileReaderScript();
        const result = await reader.read(file, {
          maxChars: 40000,
          onProgress: (status) =>
            setAttachedFile((prev) => (prev ? { ...prev, status } : prev)),
          transcribe: async (audioFile) => {
            const token = await requireToken();
            const data = await apiFetch('/api/transcribe', {
              token,
              getToken: refreshAuthToken,
              method: 'POST',
              headers: {
                'x-file-name': encodeURIComponent(audioFile.name),
                'Content-Type': audioFile.type || 'application/octet-stream',
              },
              body: audioFile,
            });
            if (typeof data.remaining_balance === 'number') {
              setBilling((prev) => ({
                ...prev,
                balance: data.remaining_balance,
                capacity: data.capacity ?? prev.capacity,
                loaded: true,
                error: false,
              }));
            }
            return data.text;
          },
        });

        setAttachedFile({
          name: file.name,
          size: file.size,
          loading: false,
          status: '',
          kind: result.kind,
          text: result.text,
          truncated: result.truncated,
        });
      } catch (error) {
        setAttachedFile(null);
        toast(error.message || 'File tidak bisa dibaca.', 'error');
      }
    },
    [user, requireToken, refreshAuthToken, toast]
  );

  const sendMessage = useCallback(
    async (textOverride) => {
      if (isTyping) return;

      const text = String(textOverride ?? input).trim();
      if (!text) return;

      if (!user) {
        toast('Login dulu untuk mulai chat.', 'info');
        handleLogin();
        return;
      }
      if (attachedFile?.loading) {
        toast('Tunggu file selesai dibaca.', 'info');
        return;
      }

      const file = attachedFile;
      const tempId = `pending-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: tempId, role: 'user', content: text, fileName: file?.name || null },
      ]);
      setInput('');
      setAttachedFile(null);
      setIsTyping(true);

      try {
        const token = await requireToken();
        const data = await apiFetch('/api/chat', {
          token,
          getToken: refreshAuthToken,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chatId: currentChatId || undefined,
            message: text,
            modelId,
            persona,
            skills: skills.filter((skill) => skill.enabled),
            fileContext: file?.text || '',
            fileName: file?.name || '',
          }),
        });

        setMessages((prev) => [
          ...prev.map((message) =>
            message.id === tempId
              ? { ...message, id: data.userMessageId ?? tempId }
              : message
          ),
          {
            id: data.assistantMessageId ?? `assistant-${Date.now()}`,
            role: 'assistant',
            content: data.reply,
            modelId,
            cost: data.cost,
            balanceAfter: data.remaining_balance,
          },
        ]);

        if (data.chatId) {
          setCurrentChatId(data.chatId);
          window.history.replaceState(
            null,
            '',
            `/chat?chat=${encodeURIComponent(data.chatId)}`
          );
        }

        setBilling((prev) => ({
          ...prev,
          balance: Number(data.remaining_balance) || 0,
          capacity: Number(data.capacity) || prev.capacity,
          lite: data.lite || prev.lite,
          loaded: true,
          error: false,
        }));
        loadChats();
      } catch (error) {
        setMessages((prev) => prev.filter((message) => message.id !== tempId));
        setInput(text);
        setAttachedFile(file);
        toast(error.message || 'Gagal mengirim pesan.', 'error');
        if (error.status === 403) refreshBilling();
        loadChats();
      } finally {
        setIsTyping(false);
      }
    },
    [
      isTyping,
      input,
      user,
      attachedFile,
      requireToken,
      currentChatId,
      modelId,
      persona,
      skills,
      handleLogin,
      toast,
      refreshAuthToken,
      loadChats,
      refreshBilling,
    ]
  );

  const handleStarter = useCallback(
    (text) => {
      if (!user) {
        handleLogin();
        return;
      }
      sendMessage(text);
    },
    [user, handleLogin, sendMessage]
  );

  const handleSelectChat = useCallback(
    (chatId) => {
      if (isTyping) {
        toast('Tunggu balasan selesai dulu.', 'info');
        return;
      }
      openChat(chatId);
    },
    [isTyping, toast, openChat]
  );

  const confirmAction = useCallback(async () => {
    if (!confirm) return;
    setConfirmBusy(true);
    try {
      const token = await requireToken();
      if (confirm.type === 'delete' && confirm.chat) {
        await apiFetch(`/api/chats/${encodeURIComponent(confirm.chat.id)}`, {
          token,
          getToken: refreshAuthToken,
          method: 'DELETE',
        });
        setChats((prev) => prev.filter((chat) => chat.id !== confirm.chat.id));
        if (currentChatId === confirm.chat.id) {
          setMessages([]);
          setCurrentChatId(null);
          window.history.replaceState(null, '', '/chat');
        }
        toast('Chat dihapus.', 'success');
      } else if (confirm.type === 'clear') {
        await apiFetch('/api/chats', { token, getToken: refreshAuthToken, method: 'DELETE' });
        setChats([]);
        setMessages([]);
        setCurrentChatId(null);
        window.history.replaceState(null, '', '/chat');
        toast('Semua riwayat chat dihapus.', 'success');
      }
      setConfirm(null);
    } catch (error) {
      toast(error.message || 'Gagal menghapus chat.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  }, [confirm, requireToken, refreshAuthToken, currentChatId, toast]);

  const persistSkills = useCallback(
    async (nextSkills, successMessage) => {
      setSettingsBusy(true);
      try {
        const token = await requireToken();
        const data = await apiFetch('/api/settings', {
          token,
          getToken: refreshAuthToken,
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ persona, skills: nextSkills }),
        });
        setSkills(Array.isArray(data.skills) ? data.skills : nextSkills);
        if (successMessage) toast(successMessage, 'success');
      } catch (error) {
        toast(error.message || 'Gagal menyimpan skill.', 'error');
        throw error;
      } finally {
        setSettingsBusy(false);
      }
    },
    [requireToken, refreshAuthToken, persona, toast]
  );

  const handleToggleSkill = useCallback(
    async (id) => {
      const target = skills.find((skill) => skill.id === id);
      if (!target) return;
      const enabling = !target.enabled;
      if (
        enabling &&
        skills.filter((skill) => skill.enabled).length >= MAX_SKILLS
      ) {
        toast(`Maksimal ${MAX_SKILLS} skill aktif. Nonaktifkan salah satu dulu.`, 'info');
        return;
      }
      const next = skills.map((skill) =>
        skill.id === id ? { ...skill, enabled: enabling } : skill
      );
      setSkills(next);
      try {
        await persistSkills(next);
      } catch {
        setSkills(skills);
      }
    },
    [skills, persistSkills, toast]
  );

  const handleAddSkill = useCallback(
    async (payload) => {
      if (skills.length >= MAX_STORED_SKILLS) {
        toast(`Maksimal ${MAX_STORED_SKILLS} skill tersimpan.`, 'info');
        return;
      }
      const enabledCount = skills.filter((skill) => skill.enabled).length;
      const next = [
        ...skills,
        {
          id: makeSkillId(),
          name: payload.name,
          description: payload.description,
          instructions: payload.instructions,
          enabled: enabledCount < MAX_SKILLS,
        },
      ];
      await persistSkills(next, 'Skill ditambahkan.');
    },
    [skills, persistSkills, toast]
  );

  const handleDeleteSkill = useCallback(
    async (skill) => {
      const next = skills.filter((item) => item.id !== skill.id);
      setSkills(next);
      try {
        await persistSkills(next, 'Skill dihapus.');
      } catch {
        setSkills(skills);
      }
    },
    [skills, persistSkills]
  );

  const handleSavePersona = useCallback(
    async (value) => {
      setSavingPersona(true);
      try {
        const token = await requireToken();
        const data = await apiFetch('/api/settings', {
          token,
          getToken: refreshAuthToken,
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ persona: value, skills }),
        });
        setPersona(typeof data.persona === 'string' ? data.persona : value);
        setSkills(Array.isArray(data.skills) ? data.skills : skills);
        setPersonaOpen(false);
        toast('Persona disimpan.', 'success');
      } catch (error) {
        toast(error.message || 'Gagal menyimpan persona.', 'error');
        throw error;
      } finally {
        setSavingPersona(false);
      }
    },
    [requireToken, refreshAuthToken, skills, toast]
  );

  const handleRedeemSuccess = useCallback(
    (data) => {
      setBilling((prev) => ({
        ...prev,
        balance: Number(data.balance) || prev.balance,
        capacity: Number(data.capacity) || prev.capacity,
        loaded: true,
        error: false,
      }));
      refreshBilling();
    },
    [refreshBilling]
  );

  const enabledSkillCount = skills.filter((skill) => skill.enabled).length;
  const model = getModel(modelId);
  const composerDisabled = !ready || !user;

  return (
    <div className="flex h-dvh overflow-hidden bg-bg">
      <div className="hidden h-full md:flex">
        <Sidebar
          user={user}
          authReady={ready}
          authError={authError}
          loggingIn={loggingIn}
          onLogin={handleLogin}
          onLogout={handleLogout}
          chats={chats}
          chatsLoading={chatsLoading}
          currentChatId={currentChatId}
          onSelectChat={handleSelectChat}
          onNewChat={handleNewChat}
          onDeleteChat={(chat) => setConfirm({ type: 'delete', chat })}
          onClearChats={() => setConfirm({ type: 'clear' })}
          modelId={modelId}
          onModelChange={setModelId}
          billing={billing}
          onTopUp={() => setBillingOpen(true)}
          skillsCount={enabledSkillCount}
          onClose={() => setSidebarOpen(false)}
        />
      </div>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-[120] md:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 h-full w-full bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative h-full w-[280px] max-w-[85vw] animate-slide-in">
            <Sidebar
              user={user}
              authReady={ready}
              authError={authError}
              loggingIn={loggingIn}
              onLogin={handleLogin}
              onLogout={handleLogout}
              chats={chats}
              chatsLoading={chatsLoading}
              currentChatId={currentChatId}
              onSelectChat={handleSelectChat}
              onNewChat={handleNewChat}
              onDeleteChat={(chat) => setConfirm({ type: 'delete', chat })}
              onClearChats={() => setConfirm({ type: 'clear' })}
              modelId={modelId}
              onModelChange={setModelId}
              billing={billing}
              onTopUp={() => setBillingOpen(true)}
              skillsCount={enabledSkillCount}
              onClose={() => setSidebarOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <main className="flex min-w-0 flex-1 flex-col">
        <ChatHeader
          modelName={model.name}
          onMenu={() => setSidebarOpen(true)}
          onOpenBilling={() => setBillingOpen(true)}
          onOpenPersona={() => setPersonaOpen(true)}
          onOpenSkills={() => setSkillsOpen(true)}
          skillsCount={enabledSkillCount}
          user={user}
          authReady={ready}
          loggingIn={loggingIn}
          onLogin={handleLogin}
        />

        <MessageList
          messages={messages}
          isTyping={isTyping}
          loggedIn={Boolean(user)}
          authReady={ready}
          loggingIn={loggingIn}
          onLogin={handleLogin}
          onStarter={handleStarter}
        />

        <div className="shrink-0 border-t border-border bg-surface/70 px-3 pb-3 pt-3 backdrop-blur safe-bottom sm:px-6">
          <Composer
            value={input}
            onChange={(value) => setInput(value.slice(0, MAX_MESSAGE_CHARS))}
            onSend={() => sendMessage()}
            onFile={handleFile}
            onRemoveFile={() => setAttachedFile(null)}
            disabled={composerDisabled}
            placeholder={
              !ready
                ? 'Menyiapkan...'
                : !user
                  ? 'Login untuk mulai chat...'
                  : 'Tanya apa saja...'
            }
            isTyping={isTyping}
            attachedFile={attachedFile}
          />
          <p className="mx-auto mt-2 max-w-3xl text-center text-[0.68rem] text-muted">
            DeepChat bisa salah. Periksa kembali informasi penting.
          </p>
        </div>
      </main>

      <BillingModal
        open={billingOpen}
        onClose={() => setBillingOpen(false)}
        onOpenRedeem={() => setRedeemOpen(true)}
        billing={billing}
        onRefresh={refreshBilling}
        getToken={requireToken}
        user={user}
      />
      <RedeemModal
        open={redeemOpen}
        onClose={() => setRedeemOpen(false)}
        getToken={requireToken}
        onSuccess={handleRedeemSuccess}
      />
      <PersonaModal
        open={personaOpen}
        onClose={() => setPersonaOpen(false)}
        value={persona}
        onSave={handleSavePersona}
        saving={savingPersona}
      />
      <SkillsModal
        open={skillsOpen}
        onClose={() => setSkillsOpen(false)}
        skills={skills}
        onToggle={handleToggleSkill}
        onAdd={handleAddSkill}
        onDelete={handleDeleteSkill}
        busy={settingsBusy}
      />
      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.type === 'clear' ? 'Hapus semua chat?' : 'Hapus chat?'}
        message={
          confirm?.type === 'clear'
            ? 'Semua riwayat obrolan di akun ini akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.'
            : confirm?.chat
              ? `Obrolan "${confirm.chat.title}" akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`
              : ''
        }
        confirmLabel={confirm?.type === 'clear' ? 'Hapus semua' : 'Hapus'}
        danger
        busy={confirmBusy}
        onConfirm={confirmAction}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
