'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { api, selectShop, type Shop } from '@/lib/api';
import { getLanguage, setLanguage, type Language } from '@/lib/i18n';

const ShopCtx = createContext({
  userId: '',
  shopName: '',
  shopId: '',
  owner: false,
  lang: 'hi' as Language,
  hi: false,
});
export const useShop = () => useContext(ShopCtx);
export default function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter(),
    path = usePathname();
  const [ctx, set] = useState<{ userId: string; shop: Shop }>();
  const [failed, error] = useState(false);
  const [lang, language] = useState<Language>('en');
  const hi = lang === 'hi';
  useEffect(() => {
    language(getLanguage());
    let live = true;
    async function check() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!live) return;
        if (!session) {
          router.replace('/login');
          return;
        }
        const id = selectShop(session.user.id);
        if (!id) {
          router.replace('/shops');
          return;
        }
        const shop = await api<Shop>('/shops/' + encodeURIComponent(id));
        if (live) set({ userId: session.user.id, shop });
      } catch (e) {
        if (!live) return;
        set(undefined);
        const code = (e as Error).message;
        if (code === '401') router.replace('/login?expired=1');
        else if (code === '403' || code === '400') router.replace('/shops');
        else error(true);
      }
    }
    check();
    const sub = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        if (!session) {
          set(undefined);
          router.replace('/login');
        } else setTimeout(check, 0);
      }
    });
    window.addEventListener('focus', check);
    return () => {
      live = false;
      sub.data.subscription.unsubscribe();
      window.removeEventListener('focus', check);
    };
  }, [router]);
  if (!ctx)
    return (
      <main className="center">
            {failed ? (
          <button onClick={() => location.reload()}>
            {hi ? 'पहुँच की जाँच नहीं हो सकी। फिर कोशिश करें।' : 'Access check failed. Retry'}
          </button>
        ) : (
          'Loading…'
        )}
      </main>
    );
  const { userId, shop } = ctx;
  return (
    <ShopCtx.Provider
      key={userId + shop.id + shop.role}
      value={{ userId, shopName: shop.name, shopId: shop.id, owner: shop.role === 'OWNER', lang, hi }}
    >
      <header className="topbar flex-wrap gap-2">
        <Link href="/shops">{shop.name} ▾</Link>
        <div className="top-actions flex-wrap">
          <Link href="/profile">{hi ? 'मेरी प्रोफ़ाइल' : 'Profile'}</Link>
          {shop.role === 'OWNER' && <Link href="/staff">Team</Link>}
          <button
            onClick={() => {
              const next = hi ? 'en' : 'hi';
              setLanguage(next);
              location.reload();
            }}
          >
          {hi ? 'English' : 'हिन्दी'}
          </button>
          <button
            onClick={async () => {
              const { error } = await supabase.auth.signOut({ scope: 'local' });
              if (error) alert(hi ? 'Sign out failed' : 'Sign out failed');
            }}
          >
            Logout
          </button>
        </div>
      </header>
      <main className="container">{children}</main>
      <nav className="tabs">
        <Link className={path === '/dashboard' ? 'on' : ''} href="/dashboard">
          Dashboard
        </Link>
        <Link className={path.startsWith('/customers') ? 'on' : ''} href="/customers">
          Customers
        </Link>
      </nav>
    </ShopCtx.Provider>
  );
}
