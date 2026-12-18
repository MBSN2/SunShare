// Seeded in-browser cooperative data store used automatically when the Spring Boot backend is not running.
// Every mutation updates localStorage so all end-to-end workflows (submit, CSV import, approve/reject,
// dashboard recalculation, emissions disclosure, community moderation, notifications) work offline.

const STORAGE_KEY = 'sunshare_demo_store_v1';

const initialState = {
  users: [
    {
      id: 1,
      name: 'Asha Patel',
      email: 'asha.prosumer@sunshare.org',
      role: 'PROSUMER',
    },
    {
      id: 2,
      name: 'Rohan Nair',
      email: 'rohan.member@sunshare.org',
      role: 'MEMBER',
    },
    {
      id: 3,
      name: 'Meera Iyer',
      email: 'meera.coordinator@sunshare.org',
      role: 'COORDINATOR',
    },
  ],
  installations: [
    {
      id: 101,
      ownerId: 1,
      ownerName: 'Asha Patel',
      type: 'SOLAR',
      capacityKw: 5.5,
      commissionedOn: '2024-03-15',
      area: 'Greenfield Ward',
      label: 'Rooftop Array #101',
    },
    {
      id: 102,
      ownerId: 1,
      ownerName: 'Asha Patel',
      type: 'SOLAR',
      capacityKw: 8.0,
      commissionedOn: '2024-09-01',
      area: 'Oakridge Block',
      label: 'Community Shed #102',
    },
    {
      id: 103,
      ownerId: 2,
      ownerName: 'Rohan Nair',
      type: 'CONSUMPTION_METER',
      capacityKw: null,
      commissionedOn: '2024-01-20',
      area: 'Greenfield Ward',
      label: 'Apt 4B Meter #103',
    },
    {
      id: 104,
      ownerId: 2,
      ownerName: 'Rohan Nair',
      type: 'SOLAR',
      capacityKw: 3.2,
      commissionedOn: '2025-01-10',
      area: 'Riverbend Co-op',
      label: 'Terrace Micro-Array #104',
    },
  ],
  readings: [
    {
      id: 1001,
      installationId: 101,
      installationLabel: 'Rooftop Array #101',
      area: 'Greenfield Ward',
      capacityKw: 5.5,
      periodStart: '2026-07-01',
      periodEnd: '2026-07-31',
      generationKwh: 640.5,
      consumptionKwh: 410.2,
      status: 'APPROVED',
      source: 'MANUAL',
      qualityFlag: 'NONE',
      qualityNote: null,
      supersedesReadingId: null,
      correctionReason: null,
      review: {
        decision: 'APPROVED',
        comment: 'Matches inverter export log.',
        reviewerName: 'Meera Iyer',
        reviewedAt: '2026-08-03T10:15:00Z',
      },
      createdAt: '2026-08-01T09:00:00Z',
    },
    {
      id: 1002,
      installationId: 102,
      installationLabel: 'Community Shed #102',
      area: 'Oakridge Block',
      capacityKw: 8.0,
      periodStart: '2026-07-01',
      periodEnd: '2026-07-31',
      generationKwh: 930.0,
      consumptionKwh: 520.0,
      status: 'APPROVED',
      source: 'CSV',
      qualityFlag: 'NONE',
      qualityNote: null,
      supersedesReadingId: null,
      correctionReason: null,
      review: {
        decision: 'APPROVED',
        comment: 'Verified bulk CSV import.',
        reviewerName: 'Meera Iyer',
        reviewedAt: '2026-08-04T11:30:00Z',
      },
      createdAt: '2026-08-02T14:20:00Z',
    },
    {
      id: 1003,
      installationId: 101,
      installationLabel: 'Rooftop Array #101',
      area: 'Greenfield Ward',
      capacityKw: 5.5,
      periodStart: '2026-08-01',
      periodEnd: '2026-08-31',
      generationKwh: 615.8,
      consumptionKwh: 445.0,
      status: 'APPROVED',
      source: 'MANUAL',
      qualityFlag: 'NONE',
      qualityNote: null,
      supersedesReadingId: null,
      correctionReason: null,
      review: {
        decision: 'APPROVED',
        comment: 'Consistent seasonal curve.',
        reviewerName: 'Meera Iyer',
        reviewedAt: '2026-09-02T09:40:00Z',
      },
      createdAt: '2026-09-01T08:10:00Z',
    },
    {
      id: 1004,
      installationId: 103,
      installationLabel: 'Apt 4B Meter #103',
      area: 'Greenfield Ward',
      capacityKw: null,
      periodStart: '2026-08-01',
      periodEnd: '2026-08-31',
      generationKwh: 0,
      consumptionKwh: 382.4,
      status: 'APPROVED',
      source: 'MANUAL',
      qualityFlag: 'NONE',
      qualityNote: null,
      supersedesReadingId: null,
      correctionReason: null,
      review: {
        decision: 'APPROVED',
        comment: 'Monthly meter photo verified.',
        reviewerName: 'Meera Iyer',
        reviewedAt: '2026-09-03T15:00:00Z',
      },
      createdAt: '2026-09-01T12:00:00Z',
    },
    {
      id: 1005,
      installationId: 101,
      installationLabel: 'Rooftop Array #101',
      area: 'Greenfield Ward',
      capacityKw: 5.5,
      periodStart: '2026-09-01',
      periodEnd: '2026-09-30',
      generationKwh: 590.2,
      consumptionKwh: 405.6,
      status: 'APPROVED',
      source: 'MANUAL',
      qualityFlag: 'NONE',
      qualityNote: null,
      supersedesReadingId: null,
      correctionReason: null,
      review: {
        decision: 'APPROVED',
        comment: 'Approved.',
        reviewerName: 'Meera Iyer',
        reviewedAt: '2026-10-02T10:05:00Z',
      },
      createdAt: '2026-10-01T07:55:00Z',
    },
    {
      id: 1006,
      installationId: 102,
      installationLabel: 'Community Shed #102',
      area: 'Oakridge Block',
      capacityKw: 8.0,
      periodStart: '2026-09-01',
      periodEnd: '2026-09-30',
      generationKwh: 884.0,
      consumptionKwh: 495.5,
      status: 'APPROVED',
      source: 'MANUAL',
      qualityFlag: 'NONE',
      qualityNote: null,
      supersedesReadingId: null,
      correctionReason: null,
      review: {
        decision: 'APPROVED',
        comment: 'Approved.',
        reviewerName: 'Meera Iyer',
        reviewedAt: '2026-10-02T10:12:00Z',
      },
      createdAt: '2026-10-01T09:30:00Z',
    },
    {
      id: 1007,
      installationId: 104,
      installationLabel: 'Terrace Micro-Array #104',
      area: 'Riverbend Co-op',
      capacityKw: 3.2,
      periodStart: '2026-10-01',
      periodEnd: '2026-10-31',
      generationKwh: 372.4,
      consumptionKwh: 290.1,
      status: 'APPROVED',
      source: 'MANUAL',
      qualityFlag: 'NONE',
      qualityNote: null,
      supersedesReadingId: null,
      correctionReason: null,
      review: {
        decision: 'APPROVED',
        comment: 'Verified.',
        reviewerName: 'Meera Iyer',
        reviewedAt: '2026-11-03T11:15:00Z',
      },
      createdAt: '2026-11-01T16:40:00Z',
    },
    {
      id: 1008,
      installationId: 101,
      installationLabel: 'Rooftop Array #101',
      area: 'Greenfield Ward',
      capacityKw: 5.5,
      periodStart: '2026-11-01',
      periodEnd: '2026-11-30',
      generationKwh: 1620.0,
      consumptionKwh: 398.0,
      status: 'PENDING',
      source: 'CSV',
      qualityFlag: 'EXCEEDS_CAPACITY',
      qualityNote: 'Exceeds plausible monthly ceiling (~1,188 kWh for 5.5 kW array at 30% peak factor).',
      supersedesReadingId: null,
      correctionReason: null,
      review: null,
      createdAt: '2026-12-01T08:45:00Z',
    },
    {
      id: 1009,
      installationId: 102,
      installationLabel: 'Community Shed #102',
      area: 'Oakridge Block',
      capacityKw: 8.0,
      periodStart: '2026-11-01',
      periodEnd: '2026-11-30',
      generationKwh: 845.0,
      consumptionKwh: 512.3,
      status: 'PENDING',
      source: 'MANUAL',
      qualityFlag: 'MISSING_PERIOD',
      qualityNote: 'Prior month (2026-10) has no approved reading on record.',
      supersedesReadingId: null,
      correctionReason: null,
      review: null,
      createdAt: '2026-12-02T10:15:00Z',
    },
    {
      id: 1010,
      installationId: 103,
      installationLabel: 'Apt 4B Meter #103',
      area: 'Greenfield Ward',
      capacityKw: null,
      periodStart: '2026-10-01',
      periodEnd: '2026-10-31',
      generationKwh: 0,
      consumptionKwh: 980.0,
      status: 'REJECTED',
      source: 'MANUAL',
      qualityFlag: 'JUMP',
      qualityNote: 'Consumption >2.5x rolling prior average (382 kWh).',
      supersedesReadingId: null,
      correctionReason: null,
      review: {
        decision: 'REJECTED',
        comment: 'Decimal point typo suspected; please resubmit corrected reading.',
        reviewerName: 'Meera Iyer',
        reviewedAt: '2026-11-05T14:20:00Z',
      },
      createdAt: '2026-11-02T09:10:00Z',
    },
  ],
  communityPosts: [
    {
      id: 201,
      authorId: 1,
      authorName: 'Asha Patel',
      title: 'Shared 15 kW Carport Canopy — Oakridge Parking Lot',
      description: 'Looking for 6 neighboring households interested in co-funding a shared shade canopy installation and tracking combined generation trends.',
      category: 'SHARED_INSTALLATION',
      status: 'PUBLISHED',
      createdAt: '2026-11-12T10:00:00Z',
    },
    {
      id: 202,
      authorId: 2,
      authorName: 'Rohan Nair',
      title: 'Group Purchase: Smart Bidirectional Sub-Meters',
      description: 'Local supplier offered an 18% cooperative discount for 12+ units to simplify monthly CSV exports.',
      category: 'GROUP_PURCHASING',
      status: 'PUBLISHED',
      createdAt: '2026-11-24T15:30:00Z',
    },
    {
      id: 203,
      authorId: 2,
      authorName: 'Rohan Nair',
      title: 'Weekend Peak-Shifting Workshop for Apartment Residents',
      description: 'Practical walkthrough on shifting laundry and water-heating loads into midday solar surplus windows.',
      category: 'ENERGY_SAVING',
      status: 'PENDING',
      createdAt: '2026-12-10T09:20:00Z',
    },
  ],
  emissionFactors: [
    {
      id: 301,
      region: 'Regional Grid (Default)',
      factorKgPerKwh: 0.716,
      source: 'CEA Grid Emission Baseline Database v19 (Weighted Avg)',
      effectiveFrom: '2025-04-01',
    },
    {
      id: 302,
      region: 'Greenfield Ward',
      factorKgPerKwh: 0.682,
      source: 'State Utility Renewable Mix Disclosure 2026',
      effectiveFrom: '2026-01-01',
    },
  ],
  notifications: [
    {
      id: 401,
      userId: 1,
      message: 'Reading #1008 (Rooftop Array #101, Nov 2026) flagged for capacity plausibility check and queued for review.',
      readAt: null,
      createdAt: '2026-12-01T08:45:05Z',
    },
    {
      id: 402,
      userId: 2,
      message: 'Reading #1010 (Apt 4B Meter #103, Oct 2026) was rejected: Decimal point typo suspected; please resubmit corrected reading.',
      readAt: null,
      createdAt: '2026-11-05T14:20:05Z',
    },
    {
      id: 403,
      userId: 3,
      message: '2 pending energy readings and 1 community post await coordinator review.',
      readAt: null,
      createdAt: '2026-12-10T09:21:00Z',
    },
  ],
  nextId: 5000,
};

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialState));
      return structuredClone(initialState);
    }
    return JSON.parse(raw);
  } catch {
    return structuredClone(initialState);
  }
}

function saveStore(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

export function evaluateQuality(installation, periodStart, generationKwh, consumptionKwh, allReadings) {
  const flags = [];
  if (installation?.capacityKw && generationKwh > installation.capacityKw * 216) {
    flags.push({
      code: 'EXCEEDS_CAPACITY',
      note: `Generation (${generationKwh} kWh) exceeds plausible ceiling (~${Math.round(installation.capacityKw * 216)} kWh for ${installation.capacityKw} kW).`,
    });
  }

  const prevReadings = allReadings.filter(
    (r) => r.installationId === installation?.id && r.status === 'APPROVED' && r.periodStart < periodStart,
  );
  if (prevReadings.length > 0) {
    const avgGen = prevReadings.reduce((s, r) => s + r.generationKwh, 0) / prevReadings.length;
    const avgCon = prevReadings.reduce((s, r) => s + r.consumptionKwh, 0) / prevReadings.length;
    if ((avgGen > 20 && generationKwh > avgGen * 2.2) || (avgCon > 20 && consumptionKwh > avgCon * 2.2)) {
      flags.push({
        code: 'JUMP',
        note: 'Reading is more than 2.2x the prior approved rolling average.',
      });
    }
  }

  // Check missing immediate prior month
  const [y, m] = periodStart.split('-').map(Number);
  if (y && m) {
    const prevDate = new Date(Date.UTC(y, m - 2, 1));
    const prevKey = prevDate.toISOString().slice(0, 7);
    const hasAnyForInstallation = allReadings.some((r) => r.installationId === installation?.id);
    const hasPrevMonth = allReadings.some(
      (r) =>
        r.installationId === installation?.id &&
        r.status === 'APPROVED' &&
        r.periodStart.startsWith(prevKey),
    );
    if (hasAnyForInstallation && !hasPrevMonth && prevReadings.length > 0) {
      flags.push({
        code: 'MISSING_PERIOD',
        note: `Prior month (${prevKey}) has no approved reading on record.`,
      });
    }
  }

  if (flags.length === 0) {
    return { qualityFlag: 'NONE', qualityNote: null };
  }
  return {
    qualityFlag: flags[0].code,
    qualityNote: flags.map((f) => f.note).join(' '),
  };
}

export const mockStore = {
  getState: loadStore,

  reset() {
    saveStore(initialState);
    return structuredClone(initialState);
  },

  login(email) {
    const state = loadStore();
    const user = state.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      const err = new Error('Invalid email or password');
      err.status = 401;
      throw err;
    }
    return { token: `demo-jwt-${user.role}-${user.id}`, user };
  },

  register({ name, email, role }) {
    const state = loadStore();
    if (state.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      const err = new Error('Email is already registered');
      err.status = 409;
      throw err;
    }
    const newUser = {
      id: ++state.nextId,
      name,
      email,
      role: role || 'MEMBER',
    };
    state.users.push(newUser);
    saveStore(state);
    return { token: `demo-jwt-${newUser.role}-${newUser.id}`, user: newUser };
  },

  listInstallations({ search = '', type = 'ALL', area = 'ALL' } = {}) {
    const state = loadStore();
    return state.installations.filter((inst) => {
      const matchesType = type === 'ALL' || inst.type === type;
      const matchesArea = area === 'ALL' || inst.area === area;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        inst.label.toLowerCase().includes(q) ||
        inst.area.toLowerCase().includes(q) ||
        inst.ownerName.toLowerCase().includes(q);
      return matchesType && matchesArea && matchesSearch;
    });
  },

  createInstallation(payload, currentUser) {
    const state = loadStore();
    const id = ++state.nextId;
    const item = {
      id,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      type: payload.type,
      capacityKw: payload.type === 'SOLAR' ? Number(payload.capacityKw) : null,
      commissionedOn: payload.commissionedOn || null,
      area: payload.area.trim(),
      label: payload.label?.trim() || `${payload.type === 'SOLAR' ? 'Solar Array' : 'Meter'} #${id}`,
    };
    state.installations.unshift(item);
    saveStore(state);
    return item;
  },

  getInstallationDetail(id) {
    const state = loadStore();
    const installation = state.installations.find((i) => i.id === Number(id));
    if (!installation) {
      const err = new Error('Installation not found');
      err.status = 404;
      throw err;
    }
    const readings = state.readings
      .filter((r) => r.installationId === installation.id)
      .sort((a, b) => b.periodStart.localeCompare(a.periodStart));
    return { installation, readings };
  },

  listReadings({ status = 'ALL', installationId = 'ALL', search = '' } = {}) {
    const state = loadStore();
    return state.readings
      .filter((r) => {
        const matchStatus = status === 'ALL' || r.status === status;
        const matchInst = installationId === 'ALL' || r.installationId === Number(installationId);
        const q = search.trim().toLowerCase();
        const matchQuery =
          !q ||
          r.installationLabel.toLowerCase().includes(q) ||
          r.area.toLowerCase().includes(q) ||
          r.periodStart.includes(q);
        return matchStatus && matchInst && matchQuery;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  submitReading(installationId, payload, currentUser) {
    const state = loadStore();
    const inst = state.installations.find((i) => i.id === Number(installationId));
    if (!inst) {
      const err = new Error('Installation not found');
      err.status = 404;
      throw err;
    }
    const gen = Number(payload.generationKwh);
    const con = Number(payload.consumptionKwh);
    if (Number.isNaN(gen) || gen < 0 || Number.isNaN(con) || con < 0) {
      const err = new Error('Generation and consumption kWh must be non-negative numbers.');
      err.status = 400;
      throw err;
    }
    if (!payload.periodStart || !payload.periodEnd || payload.periodEnd < payload.periodStart) {
      const err = new Error('Valid periodStart and periodEnd (end >= start) are required.');
      err.status = 422;
      throw err;
    }

    // Check overlapping / duplicate active readings unless submitted as correction
    const overlapping = state.readings.find(
      (r) =>
        r.installationId === inst.id &&
        (r.status === 'PENDING' || r.status === 'APPROVED') &&
        r.periodStart <= payload.periodEnd &&
        r.periodEnd >= payload.periodStart,
    );

    if (overlapping && !payload.isCorrection) {
      const err = new Error(
        `A ${overlapping.status} reading (#${overlapping.id}) already covers ${overlapping.periodStart} to ${overlapping.periodEnd}. Enable correction mode to replace it.`,
      );
      err.status = 409;
      throw err;
    }

    if (overlapping && overlapping.status === 'PENDING') {
      const err = new Error('A PENDING reading already exists for this period; wait for review before correcting.');
      err.status = 409;
      throw err;
    }

    const quality = evaluateQuality(inst, payload.periodStart, gen, con, state.readings);
    const newReading = {
      id: ++state.nextId,
      installationId: inst.id,
      installationLabel: inst.label,
      area: inst.area,
      capacityKw: inst.capacityKw,
      periodStart: payload.periodStart,
      periodEnd: payload.periodEnd,
      generationKwh: gen,
      consumptionKwh: con,
      status: 'PENDING',
      source: payload.source || 'MANUAL',
      qualityFlag: quality.qualityFlag,
      qualityNote: quality.qualityNote,
      supersedesReadingId: overlapping ? overlapping.id : null,
      correctionReason: payload.isCorrection ? payload.correctionReason || 'Submitted correction' : null,
      review: null,
      createdAt: new Date().toISOString(),
    };

    state.readings.unshift(newReading);

    // Notify coordinators
    state.users
      .filter((u) => u.role === 'COORDINATOR')
      .forEach((coord) => {
        state.notifications.unshift({
          id: ++state.nextId,
          userId: coord.id,
          message: `${currentUser.name} submitted reading #${newReading.id} for ${inst.label} (${payload.periodStart}).`,
          readAt: null,
          createdAt: new Date().toISOString(),
        });
      });

    saveStore(state);
    return newReading;
  },

  reviewReading(readingId, { decision, comment }, coordinator) {
    const state = loadStore();
    const reading = state.readings.find((r) => r.id === Number(readingId));
    if (!reading) {
      const err = new Error('Reading not found');
      err.status = 404;
      throw err;
    }
    if (reading.status !== 'PENDING') {
      const err = new Error(`Reading is already ${reading.status}`);
      err.status = 409;
      throw err;
    }
    if (decision === 'REJECTED' && !comment?.trim()) {
      const err = new Error('Please provide a reason when rejecting a reading.');
      err.status = 400;
      throw err;
    }

    if (decision === 'APPROVED') {
      // Mark any prior APPROVED reading in overlapping period as SUPERSEDED
      state.readings.forEach((other) => {
        if (
          other.id !== reading.id &&
          other.installationId === reading.installationId &&
          other.status === 'APPROVED' &&
          other.periodStart <= reading.periodEnd &&
          other.periodEnd >= reading.periodStart
        ) {
          other.status = 'SUPERSEDED';
        }
      });
    }

    reading.status = decision;
    reading.review = {
      decision,
      comment: comment?.trim() || (decision === 'APPROVED' ? 'Approved by coordinator.' : 'Rejected.'),
      reviewerName: coordinator.name,
      reviewedAt: new Date().toISOString(),
    };

    const inst = state.installations.find((i) => i.id === reading.installationId);
    if (inst) {
      state.notifications.unshift({
        id: ++state.nextId,
        userId: inst.ownerId,
        message: `Reading #${reading.id} (${inst.label}, ${reading.periodStart}) was ${decision}: ${reading.review.comment}`,
        readAt: null,
        createdAt: new Date().toISOString(),
      });
    }

    saveStore(state);
    return reading;
  },

  getCommunityInsights({ from = '', to = '', area = 'ALL' } = {}) {
    const state = loadStore();
    const approved = state.readings.filter((r) => {
      if (r.status !== 'APPROVED') return false;
      if (area !== 'ALL' && r.area !== area) return false;
      if (from && r.periodStart < from) return false;
      if (to && r.periodEnd > to) return false;
      return true;
    });

    const byMonthMap = new Map();
    approved.forEach((r) => {
      const month = r.periodStart.slice(0, 7);
      if (!byMonthMap.has(month)) {
        byMonthMap.set(month, {
          month,
          generationKwh: 0,
          consumptionKwh: 0,
          selfConsumptionKwh: 0,
          approvedCount: 0,
        });
      }
      const bucket = byMonthMap.get(month);
      bucket.generationKwh += r.generationKwh;
      bucket.consumptionKwh += r.consumptionKwh;
      bucket.approvedCount += 1;
    });

    const series = Array.from(byMonthMap.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((item) => {
        const selfConsumed = Math.min(item.generationKwh, item.consumptionKwh);
        return {
          ...item,
          generationKwh: Number(item.generationKwh.toFixed(1)),
          consumptionKwh: Number(item.consumptionKwh.toFixed(1)),
          selfConsumptionKwh: Number(selfConsumed.toFixed(1)),
          surplusKwh: Number(Math.max(0, item.generationKwh - item.consumptionKwh).toFixed(1)),
        };
      });

    const totalGen = series.reduce((s, d) => s + d.generationKwh, 0);
    const totalCon = series.reduce((s, d) => s + d.consumptionKwh, 0);
    const totalSelf = Math.min(totalGen, totalCon);

    const statusCounts = state.readings.reduce(
      (acc, r) => {
        acc[r.status] = (acc[r.status] || 0) + 1;
        return acc;
      },
      { APPROVED: 0, PENDING: 0, REJECTED: 0, SUPERSEDED: 0 },
    );

    const activeInstallations = new Set(approved.map((r) => r.installationId)).size;

    return {
      totals: {
        generationKwh: Number(totalGen.toFixed(1)),
        consumptionKwh: Number(totalCon.toFixed(1)),
        estimatedSelfConsumptionKwh: Number(totalSelf.toFixed(1)),
        selfConsumptionPct: totalCon > 0 ? Math.round((totalSelf / totalCon) * 100) : 0,
        participatingInstallations: activeInstallations,
        totalInstallations: state.installations.length,
      },
      statusCounts,
      series,
    };
  },

  listCommunityPosts({ category = 'ALL', status = 'ALL' } = {}) {
    const state = loadStore();
    return state.communityPosts
      .filter((p) => {
        const matchCat = category === 'ALL' || p.category === category;
        const matchStatus = status === 'ALL' || p.status === status;
        return matchCat && matchStatus;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  createCommunityPost(payload, currentUser) {
    const state = loadStore();
    const post = {
      id: ++state.nextId,
      authorId: currentUser.id,
      authorName: currentUser.name,
      title: payload.title.trim(),
      description: payload.description.trim(),
      category: payload.category,
      status: currentUser.role === 'COORDINATOR' ? 'PUBLISHED' : 'PENDING',
      createdAt: new Date().toISOString(),
    };
    state.communityPosts.unshift(post);
    saveStore(state);
    return post;
  },

  moderateCommunityPost(postId, status) {
    const state = loadStore();
    const post = state.communityPosts.find((p) => p.id === Number(postId));
    if (post) {
      post.status = status;
      state.notifications.unshift({
        id: ++state.nextId,
        userId: post.authorId,
        message: `Your community post "${post.title}" is now ${status}.`,
        readAt: null,
        createdAt: new Date().toISOString(),
      });
      saveStore(state);
    }
    return post;
  },

  listEmissionFactors() {
    return loadStore().emissionFactors;
  },

  createEmissionFactor(payload) {
    const state = loadStore();
    const factor = {
      id: ++state.nextId,
      region: payload.region.trim(),
      factorKgPerKwh: Number(payload.factorKgPerKwh),
      source: payload.source.trim(),
      effectiveFrom: payload.effectiveFrom,
    };
    state.emissionFactors.unshift(factor);
    saveStore(state);
    return factor;
  },

  getEnergyReport({ region = 'Regional Grid (Default)' } = {}) {
    const state = loadStore();
    const insights = this.getCommunityInsights();
    const factor =
      state.emissionFactors
        .filter((f) => f.region === region)
        .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0] || null;

    const totalInstallations = state.installations.length;
    const rows = insights.series.map((m) => {
      const monthApprovedInstallations = new Set(
        state.readings
          .filter((r) => r.status === 'APPROVED' && r.periodStart.startsWith(m.month))
          .map((r) => r.installationId),
      ).size;

      const avoidedKg = factor ? Number((m.generationKwh * factor.factorKgPerKwh).toFixed(2)) : null;

      return {
        period: m.month,
        generationKwh: m.generationKwh,
        consumptionKwh: m.consumptionKwh,
        selfConsumptionKwh: m.selfConsumptionKwh,
        participatingInstallations: monthApprovedInstallations,
        completenessPct: totalInstallations > 0 ? Math.round((monthApprovedInstallations / totalInstallations) * 100) : 0,
        avoidedCo2Kg: avoidedKg,
      };
    });

    return {
      factor,
      rows,
      flaggedReadings: state.readings.filter((r) => r.qualityFlag && r.qualityFlag !== 'NONE'),
      statusCounts: insights.statusCounts,
    };
  },

  listNotifications(userId) {
    const state = loadStore();
    return state.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  markNotificationRead(id) {
    const state = loadStore();
    const n = state.notifications.find((item) => item.id === Number(id));
    if (n && !n.readAt) {
      n.readAt = new Date().toISOString();
      saveStore(state);
    }
    return n;
  },
};
