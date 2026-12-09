import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PixelClose, PixelDice, PixelPlusBox, PixelTrash } from './PixelIcons';

type MenuCategory = 'all' | 'light' | 'cozy' | 'stress' | 'hearty' | 'special';
type ConcreteMenuCategory = Exclude<MenuCategory, 'all'>;

interface MenuItem {
  id: string;
  name: string;
  category: ConcreteMenuCategory;
  custom?: boolean;
}

const STORAGE_KEY = 'max1_menu_roulette_custom_v2';

const CATEGORY_TABS: { id: MenuCategory; label: string }[] = [
  { id: 'all', label: '아무거나' },
  { id: 'light', label: '가볍게' },
  { id: 'cozy', label: '비오거나 추울때' },
  { id: 'stress', label: '스트레스 받는 날' },
  { id: 'hearty', label: '든든하게' },
  { id: 'special', label: '평소와 다르게' },
];

const CATEGORY_LABELS: Record<ConcreteMenuCategory, string> = {
  light: '가볍게',
  cozy: '비오거나 추울때',
  stress: '스트레스 받는 날',
  hearty: '든든하게',
  special: '평소와 다르게',
};

const VALID_CONCRETE_CATEGORIES = new Set<string>(Object.keys(CATEGORY_LABELS));

const DEFAULT_MENUS: MenuItem[] = [
  // 가볍게 (9)
  { id: 'm-light-poke', name: '포케', category: 'light' },
  { id: 'm-light-gimbap', name: '김밥', category: 'light' },
  { id: 'm-light-sandwich', name: '샌드위치', category: 'light' },
  { id: 'm-light-salad', name: '샐러드', category: 'light' },
  { id: 'm-light-pho', name: '쌀국수', category: 'light' },
  { id: 'm-light-juk', name: '죽', category: 'light' },
  { id: 'm-light-soba', name: '소바', category: 'light' },
  { id: 'm-light-cvs', name: '편의점', category: 'light' },
  { id: 'm-light-veggie-steam', name: '야채찜', category: 'light' },

  // 비오거나 추울때 (9)
  { id: 'm-cozy-kalguksu', name: '칼국수', category: 'cozy' },
  { id: 'm-cozy-gukbap', name: '국밥', category: 'cozy' },
  { id: 'm-cozy-kimchi', name: '김치찌개', category: 'cozy' },
  { id: 'm-cozy-jjamppong', name: '짬뽕', category: 'cozy' },
  { id: 'm-cozy-budae', name: '부대찌개', category: 'cozy' },
  { id: 'm-cozy-shabu', name: '샤브샤브', category: 'cozy' },
  { id: 'm-cozy-dakhanmari', name: '닭한마리', category: 'cozy' },
  { id: 'm-cozy-jeongol', name: '전골', category: 'cozy' },
  { id: 'm-cozy-seolleongtang', name: '설렁탕', category: 'cozy' },

  // 스트레스 받는 날 (7)
  { id: 'm-stress-yeopddeok', name: '엽떡', category: 'stress' },
  { id: 'm-stress-malatang', name: '마라탕(샹궈)', category: 'stress' },
  { id: 'm-stress-jjimdak', name: '찜닭', category: 'stress' },
  { id: 'm-stress-dakgalbi', name: '닭갈비', category: 'stress' },
  { id: 'm-stress-nakgopsae', name: '낙곱새', category: 'stress' },
  { id: 'm-stress-gopchang', name: '야채곱창', category: 'stress' },
  { id: 'm-stress-bunsik', name: '분식', category: 'stress' },

  // 든든하게 (9)
  { id: 'm-hearty-donkatsu', name: '돈까스', category: 'hearty' },
  { id: 'm-hearty-jeyuk', name: '제육볶음', category: 'hearty' },
  { id: 'm-hearty-burger', name: '햄버거', category: 'hearty' },
  { id: 'm-hearty-ssambap', name: '쌈밥', category: 'hearty' },
  { id: 'm-hearty-chicken', name: '치킨', category: 'hearty' },
  { id: 'm-hearty-pizza', name: '피자', category: 'hearty' },
  { id: 'm-hearty-dakbokkeum', name: '닭볶음탕', category: 'hearty' },
  { id: 'm-hearty-gamjatang', name: '감자탕', category: 'hearty' },
  { id: 'm-hearty-ojingeo', name: '오징어불고기', category: 'hearty' },

  // 평소와 다르게 (11)
  { id: 'm-special-curry', name: '카레', category: 'special' },
  { id: 'm-special-thai', name: '태국음식', category: 'special' },
  { id: 'm-special-ramen', name: '라멘', category: 'special' },
  { id: 'm-special-pasta', name: '파스타', category: 'special' },
  { id: 'm-special-indian', name: '인도음식', category: 'special' },
  { id: 'm-special-mapo', name: '마파두부', category: 'special' },
  { id: 'm-special-dimsum', name: '딤섬', category: 'special' },
  { id: 'm-special-tendon', name: '텐동', category: 'special' },
  { id: 'm-special-sotbap', name: '솥밥', category: 'special' },
  { id: 'm-special-sushi', name: '초밥', category: 'special' },
  { id: 'm-special-burrito', name: '부리또', category: 'special' },
];

function loadCustomMenus(): MenuItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is MenuItem =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        VALID_CONCRETE_CATEGORIES.has(item.category)
    );
  } catch {
    return [];
  }
}

export const MenuRouletteGame: React.FC = () => {
  const [category, setCategory] = useState<MenuCategory>('all');
  const [customMenus, setCustomMenus] = useState<MenuItem[]>(() => loadCustomMenus());
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [displayItem, setDisplayItem] = useState<MenuItem | null>(null);
  const [pickedItem, setPickedItem] = useState<MenuItem | null>(null);
  const [history, setHistory] = useState<MenuItem[]>([]);
  const [showManage, setShowManage] = useState(false);
  const [newMenuName, setNewMenuName] = useState('');
  const [newMenuCategory, setNewMenuCategory] = useState<ConcreteMenuCategory>('light');

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(customMenus));
    } catch {
      // Ignore storage errors
    }
  }, [customMenus]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const allMenus = useMemo(() => [...customMenus, ...DEFAULT_MENUS], [customMenus]);

  const categoryPool = useMemo(() => {
    if (category === 'all') return allMenus;
    return allMenus.filter((m) => m.category === category);
  }, [allMenus, category]);

  const activePool = useMemo(() => {
    const excludedSet = new Set(excludedIds);
    return categoryPool.filter((m) => !excludedSet.has(m.id));
  }, [categoryPool, excludedIds]);

  const runSpin = (pool: MenuItem[]) => {
    if (spinning || pool.length === 0) return;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    setSpinning(true);
    setPickedItem(null);

    const winner = pool[Math.floor(Math.random() * pool.length)];

    if (pool.length === 1) {
      setDisplayItem(winner);
      setPickedItem(winner);
      setSpinning(false);
      setHistory((prev) => [winner, ...prev.filter((h) => h.id !== winner.id)].slice(0, 4));
      return;
    }

    const delays = [
      45, 45, 50, 55, 60, 70, 80, 90, 105, 120, 140, 165, 195, 230, 270, 320,
    ];
    let step = 0;
    let lastIdx = -1;

    const tick = () => {
      if (step < delays.length - 1) {
        let nextIdx = Math.floor(Math.random() * pool.length);
        if (nextIdx === lastIdx) {
          nextIdx = (nextIdx + 1) % pool.length;
        }
        lastIdx = nextIdx;
        setDisplayItem(pool[nextIdx]);
        const wait = delays[step];
        step += 1;
        timerRef.current = window.setTimeout(tick, wait);
      } else {
        setDisplayItem(winner);
        setPickedItem(winner);
        setSpinning(false);
        setHistory((prev) => [winner, ...prev.filter((h) => h.id !== winner.id)].slice(0, 4));
      }
    };

    tick();
  };

  const handleSpin = () => {
    runSpin(activePool);
  };

  const handleExcludeAndRespin = () => {
    if (!pickedItem || spinning) return;
    const nextExcluded = [...excludedIds, pickedItem.id];
    setExcludedIds(nextExcluded);
    const nextSet = new Set(nextExcluded);
    const nextPool = categoryPool.filter((m) => !nextSet.has(m.id));
    if (nextPool.length > 0) {
      runSpin(nextPool);
    } else {
      setDisplayItem(null);
      setPickedItem(null);
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMenuName.trim();
    if (!trimmed) return;
    const item: MenuItem = {
      id: `m-custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: trimmed,
      category: newMenuCategory,
      custom: true,
    };
    setCustomMenus((prev) => [item, ...prev]);
    setNewMenuName('');
  };

  const handleDeleteCustom = (id: string) => {
    setCustomMenus((prev) => prev.filter((m) => m.id !== id));
    setExcludedIds((prev) => prev.filter((x) => x !== id));
    if (pickedItem?.id === id) setPickedItem(null);
    if (displayItem?.id === id) setDisplayItem(null);
  };

  return (
    <section
      aria-label="메뉴 추천 랜덤 게임"
      className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card p-5 sm:p-6 space-y-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-dashed border-neutral-400 dark:border-neutral-600">
        <div className="flex items-center gap-2 font-bold text-sm sm:text-base text-[#111111] dark:text-[#F2F1EC]">
          <PixelDice size={18} />
          <span>메뉴 랜덤 뽑기</span>
        </div>
        <span className="text-xs font-mono-nums text-neutral-500 dark:text-neutral-400">
          후보 {activePool.length}개
        </span>
      </div>

      {/* Mood Category Filter Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={spinning}
              onClick={() => {
                setCategory(tab.id);
                if (tab.id !== 'all') {
                  setNewMenuCategory(tab.id);
                }
                setExcludedIds([]);
                setPickedItem(null);
                setDisplayItem(null);
              }}
              className={`min-h-[38px] px-2.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-50 ${
                active
                  ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                  : 'bg-[#FAF9F5] dark:bg-[#111111] text-[#111111] dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 hover:border-[#111111] dark:hover:border-[#E8E7E2]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Mechanical Slot Display */}
      <div
        aria-live="polite"
        className={`relative min-h-[124px] rounded-xl border-[1.5px] px-4 py-6 flex flex-col items-center justify-center text-center transition-colors ${
          pickedItem && !spinning
            ? 'bg-[#111111] text-[#F4F3EF] border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
            : 'bg-[#FAF9F5] text-[#111111] border-[#111111] dark:bg-[#111111] dark:text-[#F2F1EC] dark:border-[#E8E7E2]'
        }`}
      >
        {displayItem ? (
          <>
            <span className="text-[11px] font-mono-nums tracking-tight opacity-75 mb-1">
              {spinning
                ? '추첨 중...'
                : `${CATEGORY_LABELS[displayItem.category]} · 오늘의 메뉴`}
            </span>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight">
              {displayItem.name}
            </p>
          </>
        ) : activePool.length === 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold opacity-75">
              남은 후보가 없습니다.
            </p>
            <button
              type="button"
              onClick={() => setExcludedIds([])}
              className="text-xs font-bold underline underline-offset-4"
            >
              제외 목록 초기화
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="text-lg font-bold font-mono-nums">? ? ?</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              버튼을 눌러 오늘 메뉴를 뽑아보세요
            </p>
          </div>
        )}
      </div>

      {/* Spin / Exclude Action Buttons */}
      <div
        className={`grid gap-2 ${
          pickedItem && !spinning && activePool.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
        }`}
      >
        <button
          type="button"
          disabled={spinning || activePool.length === 0}
          onClick={handleSpin}
          className="min-h-[46px] px-4 text-sm font-bold text-white bg-[#111111] hover:bg-neutral-800 dark:bg-[#F2F1EC] dark:text-[#111111] dark:hover:bg-neutral-200 border-[1.5px] border-[#111111] dark:border-[#F2F1EC] rounded-lg analog-btn-shadow transition-colors disabled:opacity-50"
        >
          {spinning ? '뽑는 중...' : pickedItem ? '다시 돌리기' : '돌리기'}
        </button>

        {pickedItem && !spinning && activePool.length > 1 && (
          <button
            type="button"
            onClick={handleExcludeAndRespin}
            className="min-h-[46px] px-4 text-xs sm:text-sm font-bold text-[#111111] dark:text-[#F2F1EC] bg-[#FAF9F5] dark:bg-[#111111] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors whitespace-nowrap"
          >
            이건 패스 · 다시 뽑기
          </button>
        )}
      </div>

      {/* Recent Picks */}
      {history.length > 0 && (
        <div className="pt-2 flex items-center justify-between gap-2 text-[11px] font-mono-nums text-neutral-500 dark:text-neutral-400">
          <span className="truncate">
            최근: {history.map((h) => h.name).join(' → ')}
          </span>
          {excludedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setExcludedIds([])}
              className="underline underline-offset-4 whitespace-nowrap shrink-0 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
            >
              패스 {excludedIds.length}개 복원
            </button>
          )}
        </div>
      )}

      {/* Custom Menu Toggle & Manager */}
      <div className="pt-3 border-t border-dashed border-neutral-300 dark:border-neutral-700">
        <button
          type="button"
          onClick={() => setShowManage((prev) => !prev)}
          className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
        >
          {showManage ? <PixelClose size={13} /> : <PixelPlusBox size={14} />}
          <span>{showManage ? '메뉴 추가 닫기' : '내 메뉴 추가 / 관리'}</span>
        </button>

        {showManage && (
          <div className="mt-3 space-y-3">
            <form
              onSubmit={handleAddCustom}
              className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-1.5"
            >
              <input
                type="text"
                maxLength={24}
                value={newMenuName}
                onChange={(e) => setNewMenuName(e.target.value)}
                placeholder="메뉴 이름 입력"
                className="h-10 px-3 text-xs bg-[#FAF9F5] dark:bg-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[#111111] dark:text-[#F2F1EC] placeholder:text-neutral-400 focus:outline-none"
              />
              <div className="flex items-center gap-1.5">
                <select
                  value={newMenuCategory}
                  onChange={(e) =>
                    setNewMenuCategory(e.target.value as ConcreteMenuCategory)
                  }
                  aria-label="카테고리 선택"
                  className="flex-1 sm:flex-none h-10 px-2.5 text-xs font-semibold bg-[#FAF9F5] dark:bg-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[#111111] dark:text-[#F2F1EC] focus:outline-none"
                >
                  <option value="light">가볍게</option>
                  <option value="cozy">비오거나 추울때</option>
                  <option value="stress">스트레스 받는 날</option>
                  <option value="hearty">든든하게</option>
                  <option value="special">평소와 다르게</option>
                </select>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 text-xs font-bold text-white bg-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg whitespace-nowrap"
                >
                  추가
                </button>
              </div>
            </form>

            {customMenus.length > 0 && (
              <ul className="divide-y divide-dashed divide-neutral-300 dark:divide-neutral-700 text-xs">
                {customMenus.map((item) => (
                  <li
                    key={item.id}
                    className="py-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#EFECE5] dark:bg-[#222222] text-[#111111] dark:text-[#F2F1EC] rounded-xs whitespace-nowrap shrink-0">
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      <span className="font-semibold text-[#111111] dark:text-[#F2F1EC] truncate">
                        {item.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(item.id)}
                      aria-label={`${item.name} 삭제`}
                      className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
                    >
                      <PixelTrash size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
