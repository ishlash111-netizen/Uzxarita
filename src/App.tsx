import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { PickupMap } from './components/PickupMap';
import { DistrictItem, UZBEKISTAN_DISTRICTS } from './data/districts';
import {
  DEFAULT_USER_COORDS,
  formatDistance,
  getDistanceKm,
  PICKUP_POINTS,
  PickupPoint,
  REGION_FILTERS,
  RegionId,
} from './data/pickupPoints';

type SheetMode =
  | 'collapsed'
  | 'list'
  | 'detail'
  | 'district-picker'
  | 'district-detail';

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [districtQuery, setDistrictQuery] = useState('');
  const [activeRegion, setActiveRegion] = useState<RegionId>('all');
  const [districtRegionFilter, setDistrictRegionFilter] = useState<RegionId>('all');

  const [selectedPoint, setSelectedPoint] = useState<PickupPoint | null>(null);
  const [confirmedPoint, setConfirmedPoint] = useState<PickupPoint | null>(null);

  const [selectedDistrict, setSelectedDistrict] = useState<DistrictItem | null>(null);
  const [confirmedDistrict, setConfirmedDistrict] = useState<DistrictItem | null>(null);

  const [sheetMode, setSheetMode] = useState<SheetMode>('collapsed');
  const [desktopTab, setDesktopTab] = useState<'bts' | 'districts'>('bts');

  const [userCoords, setUserCoords] = useState<[number, number]>(DEFAULT_USER_COORDS);
  const [isLocating, setIsLocating] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [flyToUserTick, setFlyToUserTick] = useState(0);
  const [resetViewTick, setResetViewTick] = useState(0);
  const [fitBoundsTick, setFitBoundsTick] = useState(0);
  const [isNationwideView, setIsNationwideView] = useState(false);

  const filteredPoints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return PICKUP_POINTS.filter((point) => {
      if (activeRegion !== 'all' && point.region !== activeRegion) {
        return false;
      }
      if (!q) return true;
      return (
        point.name.toLowerCase().includes(q) ||
        point.regionLabel.toLowerCase().includes(q) ||
        point.cityOrDistrict.toLowerCase().includes(q) ||
        point.address.toLowerCase().includes(q) ||
        point.landmark.toLowerCase().includes(q)
      );
    }).sort(
      (a, b) => getDistanceKm(userCoords, a.coords) - getDistanceKm(userCoords, b.coords)
    );
  }, [searchQuery, activeRegion, userCoords]);

  const filteredDistrictsForMap = useMemo(() => {
    if (activeRegion === 'all') return UZBEKISTAN_DISTRICTS;
    return UZBEKISTAN_DISTRICTS.filter((d) => d.region === activeRegion);
  }, [activeRegion]);

  const filteredDistrictsList = useMemo(() => {
    const q = districtQuery.trim().toLowerCase();
    return UZBEKISTAN_DISTRICTS.filter((d) => {
      if (districtRegionFilter !== 'all' && d.region !== districtRegionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.shortName.toLowerCase().includes(q) ||
        d.regionLabel.toLowerCase().includes(q)
      );
    }).sort(
      (a, b) => getDistanceKm(userCoords, a.coords) - getDistanceKm(userCoords, b.coords)
    );
  }, [districtQuery, districtRegionFilter, userCoords]);

  const getNearestBtsForDistrict = (district: DistrictItem) => {
    let best: PickupPoint = PICKUP_POINTS[0];
    let bestDist = Infinity;
    for (const p of PICKUP_POINTS) {
      const dist = getDistanceKm(district.coords, p.coords);
      if (dist < bestDist) {
        bestDist = dist;
        best = p;
      }
    }
    return { point: best, distanceKm: bestDist };
  };

  const handleSelectRegion = (region: RegionId) => {
    setActiveRegion(region);
    setSelectedPoint(null);
    setConfirmedPoint(null);
    setIsNationwideView(region === 'all');
    window.setTimeout(() => {
      setFitBoundsTick((t) => t + 1);
    }, 20);
  };

  const handleShowUzbekistan = () => {
    setActiveRegion('all');
    setSearchQuery('');
    setSelectedPoint(null);
    setConfirmedPoint(null);
    setSelectedDistrict(null);
    setIsNationwideView(true);
    setSheetMode('collapsed');
    window.setTimeout(() => {
      setFitBoundsTick((t) => t + 1);
    }, 20);
  };

  const handleSelectPoint = (point: PickupPoint) => {
    setSelectedPoint(point);
    setConfirmedPoint(null);
    setSelectedDistrict(null);
    setConfirmedDistrict(null);
    setDesktopTab('bts');
    setSheetMode('detail');
    setGeoNotice(null);
  };

  const handleConfirmPoint = (point: PickupPoint) => {
    setConfirmedPoint(point);
    setSelectedPoint(point);
    setConfirmedDistrict(null);
    setSelectedDistrict(null);
    setSheetMode('detail');
  };

  const handleSelectDistrict = (district: DistrictItem) => {
    setSelectedDistrict(district);
    setConfirmedDistrict(null);
    setSelectedPoint(null);
    setConfirmedPoint(null);
    setDesktopTab('districts');
    setSheetMode('district-detail');
    setGeoNotice(null);
  };

  const handleConfirmDistrict = (district: DistrictItem) => {
    setConfirmedDistrict(district);
    setSelectedDistrict(district);
    setConfirmedPoint(null);
    setSelectedPoint(null);
    setSheetMode('district-detail');
  };

  const handleOpenDistrictPicker = () => {
    setDesktopTab('districts');
    setDistrictRegionFilter(activeRegion);
    setSheetMode('district-picker');
  };

  const handleBackClick = () => {
    if (confirmedPoint) {
      setConfirmedPoint(null);
      return;
    }
    if (confirmedDistrict) {
      setConfirmedDistrict(null);
      return;
    }
    if (sheetMode === 'detail' || sheetMode === 'district-detail') {
      setSelectedPoint(null);
      setSelectedDistrict(null);
      setSheetMode('collapsed');
      return;
    }
    if (sheetMode === 'list' || sheetMode === 'district-picker') {
      setSearchQuery('');
      setDistrictQuery('');
      setSheetMode('collapsed');
      return;
    }
    setResetViewTick((t) => t + 1);
  };

  const handleLocateMe = () => {
    setGeoNotice(null);

    if (!('geolocation' in navigator)) {
      setFlyToUserTick((t) => t + 1);
      setGeoNotice("Brauzer geolokatsiyani qo'llab-quvvatlamaydi — joriy nuqta ko'rsatilmoqda.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        setUserCoords([pos.coords.latitude, pos.coords.longitude]);
        setFlyToUserTick((t) => t + 1);
      },
      () => {
        setIsLocating(false);
        setFlyToUserTick((t) => t + 1);
        setGeoNotice("Joylashuvga ruxsat berilmadi — joriy nuqta ko'rsatilmoqda.");
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 30000 }
    );
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (sheetMode !== 'list') {
      setSheetMode('list');
    }
  };

  const handleMapTap = () => {
    if (sheetMode === 'list' || sheetMode === 'district-picker') {
      setSheetMode('collapsed');
    }
  };

  const activeDetailPoint = confirmedPoint ?? selectedPoint;
  const activeDetailDistrict = confirmedDistrict ?? selectedDistrict;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-white text-[#14151A]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-slate-100 bg-white px-2 lg:px-5">
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleBackClick}
            aria-label="Orqaga"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#14151A] transition-colors hover:bg-slate-100 active:bg-slate-200 focus-visible:outline-2 focus-visible:outline-[#FF6B00]"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2} />
          </button>
          <h1 className="truncate text-[18px] font-semibold tracking-[-0.015em] text-[#14151A]">
            Topshirish punktini tanlang
          </h1>
        </div>

        {/* Nationwide quick switch + count */}
        <div className="flex shrink-0 items-center gap-2 pr-1">
          <button
            type="button"
            onClick={handleShowUzbekistan}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F2F4F7] px-2.5 text-xs font-medium text-[#14151A] transition-colors hover:bg-slate-200 active:scale-[0.98]"
          >
            <Globe className="h-3.5 w-3.5 text-[#FF6B00]" />
            <span>O&apos;zbekiston</span>
          </button>
          <div className="hidden items-center gap-2 text-xs font-medium text-slate-500 lg:flex">
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{filteredPoints.length} BTS</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{UZBEKISTAN_DISTRICTS.length} TM</span>
          </div>
        </div>
      </header>

      {/* Main Content Area: Split on Desktop, Full-Bleed Map + Bottom Sheet on Mobile */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Desktop Left Sidebar */}
        <aside className="hidden w-[400px] shrink-0 flex-col border-r border-slate-200 bg-white xl:w-[420px] lg:flex">
          <div className="border-b border-slate-100 p-4">
            {/* Tumanni tanlash button ABOVE search bar */}
            <button
              type="button"
              onClick={() => {
                if (desktopTab === 'districts') {
                  setDesktopTab('bts');
                } else {
                  handleOpenDistrictPicker();
                }
              }}
              className={`mb-2.5 flex h-11 w-full items-center justify-between rounded-xl border px-3.5 text-left transition-colors ${
                desktopTab === 'districts'
                  ? 'border-[#1E293B] bg-[#1E293B] text-white'
                  : 'border-slate-200 bg-white text-[#14151A] hover:bg-slate-50'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-extrabold ${
                    desktopTab === 'districts'
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-[#1E293B] text-white'
                  }`}
                >
                  TM
                </span>
                <span className="truncate text-[13px] font-semibold">
                  {confirmedDistrict
                    ? `Tuman: ${confirmedDistrict.name}`
                    : desktopTab === 'districts'
                      ? 'BTS punktlariga qaytish'
                      : 'Yaqin punkt yo‘qmi? Tumanni tanlang'}
                </span>
              </span>
              <ChevronRight
                className={`h-4 w-4 shrink-0 ${
                  desktopTab === 'districts' ? 'text-slate-300' : 'text-slate-400'
                }`}
              />
            </button>

            {desktopTab === 'bts' ? (
              <>
                <div className="relative flex h-12 items-center rounded-xl bg-[#F2F4F7] px-3.5 focus-within:ring-2 focus-within:ring-[#FF6B00]">
                  <Search className="mr-2.5 h-5 w-5 shrink-0 text-[#8B919E]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Manzil yoki mo'ljal orqali topish"
                    aria-label="Manzil yoki mo'ljal orqali topish"
                    className="h-full w-full bg-transparent text-[15px] text-[#14151A] placeholder:text-[#7E8494] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Qidiruvni tozalash"
                      className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Region Filter Buttons */}
                <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
                  {REGION_FILTERS.map((reg) => {
                    const isActive = activeRegion === reg.id;
                    return (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => handleSelectRegion(reg.id)}
                        className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-[#FF6B00] text-white'
                            : 'bg-[#F2F4F7] text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {reg.label}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="relative flex h-12 items-center rounded-xl bg-[#F2F4F7] px-3.5 focus-within:ring-2 focus-within:ring-[#1E293B]">
                  <Search className="mr-2.5 h-5 w-5 shrink-0 text-[#8B919E]" />
                  <input
                    type="text"
                    value={districtQuery}
                    onChange={(e) => setDistrictQuery(e.target.value)}
                    placeholder="Tuman yoki shahar nomini kiriting"
                    aria-label="Tuman yoki shahar nomini kiriting"
                    className="h-full w-full bg-transparent text-[15px] text-[#14151A] placeholder:text-[#7E8494] focus:outline-none"
                  />
                  {districtQuery && (
                    <button
                      type="button"
                      onClick={() => setDistrictQuery('')}
                      aria-label="Tozalash"
                      className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
                  {REGION_FILTERS.map((reg) => {
                    const isActive = districtRegionFilter === reg.id;
                    return (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => setDistrictRegionFilter(reg.id)}
                        className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-[#1E293B] text-white'
                            : 'bg-[#F2F4F7] text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {reg.label}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Scrollable List (BTS Branches OR Districts) */}
          <div className="min-h-0 flex-1 overflow-y-auto">
            {desktopTab === 'bts' ? (
              filteredPoints.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                  <MapPin className="mb-3 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-semibold text-[#14151A]">
                    Mos topshirish punkti topilmadi
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Yaqin punkt topilmasa, yashayotgan tumaningizni (TM) belgilashingiz mumkin.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenDistrictPicker}
                    className="mt-4 rounded-lg bg-[#1E293B] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Tumanni tanlash (TM)
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {filteredPoints.map((point) => {
                    const isSelected = activeDetailPoint?.id === point.id;
                    const distance = formatDistance(getDistanceKm(userCoords, point.coords));
                    return (
                      <li key={point.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectPoint(point)}
                          className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors ${
                            isSelected ? 'bg-[#FFF5EE]' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] font-semibold text-[#14151A]">
                              {point.name}
                            </span>
                            <p className="mt-0.5 truncate text-[13px] text-slate-600">
                              {point.address}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                              <span className="truncate">{point.cityOrDistrict}</span>
                              <span aria-hidden="true">·</span>
                              <span className="shrink-0 tabular-nums font-medium text-[#FF6B00]">
                                {distance}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate tabular-nums">{point.hours}</span>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )
            ) : filteredDistrictsList.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-semibold text-[#14151A]">Tuman topilmadi</p>
                <p className="mt-1 text-xs text-slate-500">
                  Boshqa tuman nomini kiritib ko&apos;ring.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredDistrictsList.map((district) => {
                  const isSelected = activeDetailDistrict?.id === district.id;
                  const nearest = getNearestBtsForDistrict(district);
                  return (
                    <li key={district.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectDistrict(district)}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                          isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1E293B] text-[11px] font-extrabold text-white">
                            TM
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[14px] font-semibold text-[#14151A]">
                              {district.name}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                              <span className="truncate">{district.regionLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span className="shrink-0 tabular-nums text-[#FF6B00]">
                                Eng yaqin BTS: {formatDistance(nearest.distanceKm)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Desktop Selected / Confirmed Footer Card (BTS Point OR District TM) */}
          {activeDetailPoint && (
            <div className="border-t border-slate-200 bg-white p-4">
              {confirmedPoint ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#14151A]">
                        Punkt tanlandi: {confirmedPoint.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {confirmedPoint.address} · {confirmedPoint.landmark}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmedPoint(null)}
                    className="h-11 w-full rounded-xl bg-[#F2F4F7] text-sm font-semibold text-[#14151A] transition-colors hover:bg-slate-200"
                  >
                    Boshqa punkt tanlash
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <h2 className="text-[15px] font-semibold text-[#14151A]">
                      {activeDetailPoint.name}
                    </h2>
                    <p className="mt-0.5 text-[13px] text-slate-600">
                      {activeDetailPoint.regionLabel}, {activeDetailPoint.cityOrDistrict} —{' '}
                      {activeDetailPoint.address}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Mo&apos;ljal: {activeDetailPoint.landmark}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {activeDetailPoint.hours}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {activeDetailPoint.phone}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleConfirmPoint(activeDetailPoint)}
                    className="h-12 w-full rounded-xl bg-[#FF6B00] text-sm font-semibold text-white transition-colors hover:bg-[#E85F00] active:scale-[0.99]"
                  >
                    Ushbu punktni tanlash
                  </button>
                </div>
              )}
            </div>
          )}

          {!activeDetailPoint && activeDetailDistrict && (
            <div className="border-t border-slate-200 bg-white p-4">
              {confirmedDistrict ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#14151A]">
                        Tuman belgilandi: {confirmedDistrict.name} (TM)
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {confirmedDistrict.regionLabel} · Eng yaqin BTS:{' '}
                        {getNearestBtsForDistrict(confirmedDistrict).point.name} (
                        {formatDistance(getNearestBtsForDistrict(confirmedDistrict).distanceKm)})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmedDistrict(null)}
                    className="h-11 w-full rounded-xl bg-[#F2F4F7] text-sm font-semibold text-[#14151A] transition-colors hover:bg-slate-200"
                  >
                    Boshqa tuman tanlash
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1E293B] text-[11px] font-extrabold text-white">
                      TM
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-[15px] font-semibold text-[#14151A]">
                        {activeDetailDistrict.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {activeDetailDistrict.regionLabel} · Tuman markazi (TM)
                      </p>
                    </div>
                  </div>

                  {(() => {
                    const nearest = getNearestBtsForDistrict(activeDetailDistrict);
                    return (
                      <div className="rounded-xl bg-[#F2F4F7] px-3 py-2.5 text-xs">
                        <p className="font-medium text-[#14151A]">
                          Eng yaqin BTS punkti: {nearest.point.name}
                        </p>
                        <p className="mt-0.5 text-slate-600">
                          {nearest.point.address} ·{' '}
                          <span className="font-semibold text-[#FF6B00] tabular-nums">
                            {formatDistance(nearest.distanceKm)}
                          </span>
                        </p>
                      </div>
                    );
                  })()}

                  <button
                    type="button"
                    onClick={() => handleConfirmDistrict(activeDetailDistrict)}
                    className="h-12 w-full rounded-xl bg-[#1E293B] text-sm font-semibold text-white transition-colors hover:bg-slate-800 active:scale-[0.99]"
                  >
                    Ushbu tumanni belgilash
                  </button>
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Map Canvas */}
        <main className="relative min-h-0 flex-1">
          <PickupMap
            points={filteredPoints}
            districts={filteredDistrictsForMap}
            selectedPointId={activeDetailPoint?.id ?? null}
            selectedDistrictId={activeDetailDistrict?.id ?? null}
            userCoords={userCoords}
            flyToUserTick={flyToUserTick}
            resetViewTick={resetViewTick}
            fitBoundsTick={fitBoundsTick}
            isNationwideView={isNationwideView}
            onSelectPoint={handleSelectPoint}
            onSelectDistrict={handleSelectDistrict}
            onMapTap={handleMapTap}
          />

          {/* Geolocation Notice Banner */}
          {geoNotice && (
            <div
              role="status"
              className="absolute left-3 right-3 top-3 z-20 mx-auto flex max-w-md items-center justify-between gap-2 rounded-xl bg-[#1E2026]/95 px-3.5 py-2.5 text-xs font-medium text-white shadow-lg backdrop-blur-sm"
            >
              <span>{geoNotice}</span>
              <button
                type="button"
                onClick={() => setGeoNotice(null)}
                aria-label="Yopish"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Floating GPS Target Button (Bottom Right) */}
          <button
            type="button"
            onClick={handleLocateMe}
            aria-label="Mening joylashuvimni ko'rsatish"
            title="Mening joylashuvim"
            className={`absolute right-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#14151A] shadow-[0_4px_16px_rgba(15,23,42,0.18)] transition-all hover:bg-slate-50 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#FF6B00] ${
              sheetMode === 'collapsed' ? 'bottom-[136px] lg:bottom-6' : 'bottom-4 lg:bottom-6'
            } ${sheetMode !== 'collapsed' ? 'hidden lg:flex' : 'flex'}`}
          >
            {isLocating ? (
              <LocateFixed className="h-5 w-5 animate-spin text-[#FF6B00]" />
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                className="h-[22px] w-[22px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 21s-6-5.35-6-10.5a6 6 0 1 1 12 0C18 15.65 12 21 12 21Z" />
                <circle cx="12" cy="10.5" r="2.2" />
              </svg>
            )}
          </button>

          {/* Mobile Bottom Sheet */}
          <section
            aria-label="Topshirish punktini yoki tumanni tanlash"
            className="absolute inset-x-0 bottom-0 z-30 rounded-t-[20px] bg-white shadow-[0_-4px_24px_rgba(15,23,42,0.10)] lg:hidden"
          >
            {/* Collapsed State — Tumanni tanlash button RIGHT ABOVE search bar */}
            {sheetMode === 'collapsed' && (
              <div className="space-y-2.5 px-4 pb-3.5 pt-3">
                <button
                  type="button"
                  onClick={handleOpenDistrictPicker}
                  className="flex h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-left transition-colors active:bg-slate-50"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#1E293B] text-[10px] font-extrabold text-white">
                      TM
                    </span>
                    <span className="truncate text-[13px] font-semibold text-[#14151A]">
                      {confirmedDistrict
                        ? `Belgilangan tuman: ${confirmedDistrict.name}`
                        : 'Tumanni tanlash'}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-[#FF6B00]">
                    <span>{confirmedDistrict ? "O'zgartirish" : 'Tanlash'}</span>
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </button>

                <div className="relative flex h-12 items-center rounded-xl bg-[#F2F4F7] px-3.5">
                  <Search className="mr-2.5 h-5 w-5 shrink-0 text-[#8B919E]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSheetMode('list')}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Manzil yoki mo'ljal orqali topish"
                    aria-label="Manzil yoki mo'ljal orqali topish"
                    className="h-full w-full bg-transparent text-[15px] text-[#14151A] placeholder:text-[#7E8494] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Tozalash"
                      className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Expanded BTS Search & List State */}
            {sheetMode === 'list' && (
              <div className="flex max-h-[68dvh] flex-col">
                <div className="flex justify-center pt-2.5 pb-1">
                  <button
                    type="button"
                    onClick={() => setSheetMode('collapsed')}
                    aria-label="Ro'yxatni yopish"
                    className="flex h-5 w-16 items-center justify-center"
                  >
                    <span className="h-1 w-10 rounded-full bg-slate-300" />
                  </button>
                </div>

                <div className="border-b border-slate-100 px-4 pb-3 pt-1">
                  {/* Tumanni tanlash button above search */}
                  <button
                    type="button"
                    onClick={handleOpenDistrictPicker}
                    className="mb-2.5 flex h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-left active:bg-slate-50"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#1E293B] text-[10px] font-extrabold text-white">
                        TM
                      </span>
                      <span className="truncate text-[13px] font-semibold text-[#14151A]">
                        Yaqin punkt yo‘qmi? Tumanni tanlang
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>

                  <div className="flex items-center gap-2">
                    <div className="relative flex h-12 flex-1 items-center rounded-xl bg-[#F2F4F7] px-3.5 focus-within:ring-2 focus-within:ring-[#FF6B00]">
                      <Search className="mr-2.5 h-5 w-5 shrink-0 text-[#8B919E]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        placeholder="Manzil yoki mo'ljal orqali topish"
                        aria-label="Manzil yoki mo'ljal orqali topish"
                        autoFocus
                        className="h-full w-full bg-transparent text-[15px] text-[#14151A] placeholder:text-[#7E8494] focus:outline-none"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Qidiruvni tozalash"
                          className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSheetMode('collapsed')}
                      className="flex h-12 shrink-0 items-center px-2 text-sm font-medium text-slate-600"
                    >
                      Xarita
                    </button>
                  </div>

                  {/* Region Filter Buttons */}
                  <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {REGION_FILTERS.map((reg) => {
                      const isActive = activeRegion === reg.id;
                      return (
                        <button
                          key={reg.id}
                          type="button"
                          onClick={() => handleSelectRegion(reg.id)}
                          className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                            isActive
                              ? 'bg-[#FF6B00] text-white'
                              : 'bg-[#F2F4F7] text-slate-700'
                          }`}
                        >
                          {reg.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                  {filteredPoints.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <p className="text-sm font-semibold text-[#14151A]">
                        Mos punkt topilmadi
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Yaqin BTS punkti bo&apos;lmasa, tumaningizni (TM) belgilang.
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenDistrictPicker}
                        className="mt-4 h-11 rounded-xl bg-[#1E293B] px-5 text-xs font-semibold text-white"
                      >
                        Tumanni tanlash
                      </button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {filteredPoints.map((point) => {
                        const distance = formatDistance(getDistanceKm(userCoords, point.coords));
                        return (
                          <li key={point.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectPoint(point)}
                              className="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-slate-50"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[14px] font-semibold text-[#14151A]">
                                  {point.name}
                                </p>
                                <p className="mt-0.5 truncate text-[13px] text-slate-600">
                                  {point.address} · {point.landmark}
                                </p>
                                <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                  <span className="truncate">{point.cityOrDistrict}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="shrink-0 tabular-nums font-medium text-[#FF6B00]">
                                    {distance}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate tabular-nums">{point.hours}</span>
                                </div>
                              </div>
                              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* Mobile District Picker Sheet (All Uzbekistan Districts - TM) */}
            {sheetMode === 'district-picker' && (
              <div className="flex max-h-[72dvh] flex-col">
                <div className="flex justify-center pt-2.5 pb-1">
                  <button
                    type="button"
                    onClick={() => setSheetMode('collapsed')}
                    aria-label="Yopish"
                    className="flex h-5 w-16 items-center justify-center"
                  >
                    <span className="h-1 w-10 rounded-full bg-slate-300" />
                  </button>
                </div>

                <div className="border-b border-slate-100 px-4 pb-3 pt-1">
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#1E293B] text-[10px] font-extrabold text-white">
                        TM
                      </span>
                      <h2 className="text-[15px] font-bold text-[#14151A]">
                        Yashayotgan tumaningizni tanlang
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSheetMode('collapsed')}
                      aria-label="Yopish"
                      className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="relative flex h-12 items-center rounded-xl bg-[#F2F4F7] px-3.5 focus-within:ring-2 focus-within:ring-[#1E293B]">
                    <Search className="mr-2.5 h-5 w-5 shrink-0 text-[#8B919E]" />
                    <input
                      type="text"
                      value={districtQuery}
                      onChange={(e) => setDistrictQuery(e.target.value)}
                      placeholder="Tuman yoki shahar nomini kiriting"
                      aria-label="Tuman yoki shahar nomini kiriting"
                      autoFocus
                      className="h-full w-full bg-transparent text-[15px] text-[#14151A] placeholder:text-[#7E8494] focus:outline-none"
                    />
                    {districtQuery && (
                      <button
                        type="button"
                        onClick={() => setDistrictQuery('')}
                        aria-label="Tozalash"
                        className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {REGION_FILTERS.map((reg) => {
                      const isActive = districtRegionFilter === reg.id;
                      return (
                        <button
                          key={reg.id}
                          type="button"
                          onClick={() => setDistrictRegionFilter(reg.id)}
                          className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                            isActive
                              ? 'bg-[#1E293B] text-white'
                              : 'bg-[#F2F4F7] text-slate-700'
                          }`}
                        >
                          {reg.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                  {filteredDistrictsList.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <p className="text-sm font-semibold text-[#14151A]">Tuman topilmadi</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Boshqa tuman nomini kiriting yoki viloyatni almashtiring.
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {filteredDistrictsList.map((district) => {
                        const nearest = getNearestBtsForDistrict(district);
                        return (
                          <li key={district.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectDistrict(district)}
                              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-slate-50"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1E293B] text-[11px] font-extrabold text-white">
                                  TM
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-[14px] font-semibold text-[#14151A]">
                                    {district.name}
                                  </p>
                                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                                    <span className="truncate">{district.regionLabel}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="shrink-0 tabular-nums text-[#FF6B00]">
                                      BTS: {formatDistance(nearest.distanceKm)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* Selected BTS Pickup Point Detail / Confirmation Sheet */}
            {sheetMode === 'detail' && activeDetailPoint && (
              <div className="px-4 pb-5 pt-2.5">
                <div className="mb-2 flex justify-center">
                  <span className="h-1 w-10 rounded-full bg-slate-300" />
                </div>

                {confirmedPoint ? (
                  <div className="space-y-4">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                      <div>
                        <p className="text-xs font-semibold text-emerald-700">
                          Topshirish punkti tanlandi
                        </p>
                        <h2 className="mt-0.5 text-[16px] font-bold text-[#14151A]">
                          {confirmedPoint.name}
                        </h2>
                        <p className="mt-1 text-[13px] text-slate-600">
                          {confirmedPoint.regionLabel}, {confirmedPoint.cityOrDistrict} —{' '}
                          {confirmedPoint.address}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Mo&apos;ljal: {confirmedPoint.landmark} · {confirmedPoint.hours}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedPoint(null);
                        setSelectedPoint(null);
                        setSheetMode('collapsed');
                      }}
                      className="h-12 w-full rounded-xl bg-[#F2F4F7] text-sm font-semibold text-[#14151A] active:scale-[0.99]"
                    >
                      Boshqa punkt tanlash
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-[16px] font-bold text-[#14151A]">
                          {activeDetailPoint.name}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span>{activeDetailPoint.cityOrDistrict}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums font-semibold text-[#FF6B00]">
                            {formatDistance(
                              getDistanceKm(userCoords, activeDetailPoint.coords)
                            )}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{activeDetailPoint.hours}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPoint(null);
                          setSheetMode('collapsed');
                        }}
                        aria-label="Yopish"
                        className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="space-y-1 border-t border-slate-100 pt-2.5 text-[13px] text-slate-700">
                      <p className="font-medium text-[#14151A]">
                        {activeDetailPoint.regionLabel} · {activeDetailPoint.address}
                      </p>
                      <p className="text-slate-600">
                        Mo&apos;ljal: {activeDetailPoint.landmark}
                      </p>
                      <p className="pt-1 text-xs text-slate-500">
                        {activeDetailPoint.hasFittingRoom
                          ? "Sinab ko'rish xonasi mavjud"
                          : 'Tezkor topshirish punkti'}{' '}
                        · Karta va naqd to&apos;lov · {activeDetailPoint.maxWeightKg} kg gacha ·{' '}
                        {activeDetailPoint.phone}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleConfirmPoint(activeDetailPoint)}
                      className="h-12 w-full rounded-xl bg-[#FF6B00] text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-[#E85F00] active:scale-[0.99]"
                    >
                      Ushbu punktni tanlash
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Selected District (TM) Detail / Confirmation Sheet */}
            {sheetMode === 'district-detail' && activeDetailDistrict && (
              <div className="px-4 pb-5 pt-2.5">
                <div className="mb-2 flex justify-center">
                  <span className="h-1 w-10 rounded-full bg-slate-300" />
                </div>

                {confirmedDistrict ? (
                  <div className="space-y-4">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                      <div>
                        <p className="text-xs font-semibold text-emerald-700">
                          Yashash tumani belgilandi
                        </p>
                        <h2 className="mt-0.5 text-[16px] font-bold text-[#14151A]">
                          {confirmedDistrict.name} (TM)
                        </h2>
                        <p className="mt-1 text-[13px] text-slate-600">
                          {confirmedDistrict.regionLabel} · Tuman markazi
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Eng yaqin BTS punkti:{' '}
                          {getNearestBtsForDistrict(confirmedDistrict).point.name} (
                          {formatDistance(
                            getNearestBtsForDistrict(confirmedDistrict).distanceKm
                          )}
                          )
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedDistrict(null);
                        setSelectedDistrict(null);
                        setSheetMode('collapsed');
                      }}
                      className="h-12 w-full rounded-xl bg-[#F2F4F7] text-sm font-semibold text-[#14151A] active:scale-[0.99]"
                    >
                      Boshqa tuman yoki punkt tanlash
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1E293B] text-[11px] font-extrabold text-white">
                          TM
                        </span>
                        <div className="min-w-0">
                          <h2 className="text-[16px] font-bold text-[#14151A]">
                            {activeDetailDistrict.name}
                          </h2>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {activeDetailDistrict.regionLabel} · Tuman markazi (TM)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDistrict(null);
                          setSheetMode('collapsed');
                        }}
                        aria-label="Yopish"
                        className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    {(() => {
                      const nearest = getNearestBtsForDistrict(activeDetailDistrict);
                      return (
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F2F4F7] px-3.5 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#14151A]">
                              Eng yaqin BTS: {nearest.point.name}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-600">
                              {nearest.point.address} ·{' '}
                              <span className="font-semibold text-[#FF6B00] tabular-nums">
                                {formatDistance(nearest.distanceKm)}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectPoint(nearest.point)}
                            className="flex h-9 shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-semibold text-[#FF6B00] shadow-xs"
                          >
                            <Navigation className="h-3.5 w-3.5" />
                            <span>Ko&apos;rish</span>
                          </button>
                        </div>
                      );
                    })()}

                    <button
                      type="button"
                      onClick={() => handleConfirmDistrict(activeDetailDistrict)}
                      className="h-12 w-full rounded-xl bg-[#1E293B] text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 active:scale-[0.99]"
                    >
                      Ushbu tumanni belgilash
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
