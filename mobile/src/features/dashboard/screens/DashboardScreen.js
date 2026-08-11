import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ScreenContainer from '../../../shared/components/ScreenContainer';
import { colors } from '../../../shared/theme/colors';
import { spacing } from '../../../shared/theme/spacing';
import { borders } from '../../../shared/theme/borders';
import { shadows } from '../../../shared/theme/shadows';
import { useHomeContext } from '../../home/context/HomeContext';
import { useDevices } from '../../devices';
import { useAuth } from '../../auth/context/AuthContext';
import { useFloors } from '../../floors/hooks/useFloors';
import { useNotifications } from '../../notifications';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_MARGIN = 16;
const CARD_INNER = 14;

/* ──────────────────── Helpers ──────────────────── */

function formatTimeAgo(ts) {
  if (!ts) return 'just now';
  const d = typeof ts === 'string' ? new Date(ts) : ts?.toDate ? ts.toDate() : new Date(ts);
  const diff = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diff < 1) return 'just now';
  if (diff < 60) return `${diff}m ago`;
  const hr = Math.floor(diff / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/* ──────────────────── Live Clock ──────────────────── */

function LiveClock() {
  const [t, setT] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i); }, []);
  const hrs = t.getHours();
  const min = t.getMinutes().toString().padStart(2, '0');
  const period = hrs >= 12 ? 'PM' : 'AM';
  const h12 = hrs % 12 || 12;
  const dateStr = t.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  return (
    <View style={s.clock}>
      <Text style={s.clockTime}>{h12}:{min}</Text>
      <View style={s.clockMeta}>
        <Text style={s.clockPeriod}>{period}</Text>
        <Text style={s.clockDate}>{dateStr}</Text>
      </View>
    </View>
  );
}

/* ──────────────────── Section Header ──────────────────── */

function SectionHeader({ title, badge, onPress, actionLabel }) {
  return (
    <View style={s.sectionHeader}>
      <View style={s.sectionTitleRow}>
        <Text style={s.sectionTitle}>{title}</Text>
        {badge != null && (
          <View style={s.sectionBadge}>
            <Text style={s.sectionBadgeText}>{badge}</Text>
          </View>
        )}
      </View>
      {onPress && (
        <Pressable onPress={onPress}>
          <Text style={s.seeAll}>{actionLabel || 'See All'}</Text>
        </Pressable>
      )}
    </View>
  );
}

/* ──────────────────── Power Overview Card ──────────────────── */

function PowerOverview({ active, total, errorCount, dcCount }) {
  const ratio = total > 0 ? active / total : 0;
  const barColor = ratio >= 0.7 ? colors.danger : ratio >= 0.4 ? colors.warning : colors.primary;
  const [pulse, setPulse] = useState(false);
  useEffect(() => { const i = setInterval(() => setPulse(p => !p), 2000); return () => clearInterval(i); }, []);

  return (
    <View style={s.powerCard}>
      <View style={s.powerTop}>
        {/* Ring */}
        <View style={[s.powerRing, { borderColor: barColor, opacity: pulse ? 0.7 : 1 }]}>
          <View style={[s.powerRingInner, { backgroundColor: `${barColor}18` }]}>
            <MaterialCommunityIcons name="flash" size={20} color={barColor} />
            <Text style={[s.powerRingNum, { color: barColor }]}>{active}</Text>
            <Text style={s.powerRingLabel}>ONLINE</Text>
          </View>
        </View>

        {/* Info */}
        <View style={s.powerInfo}>
          <Text style={s.powerTitle}>Power Grid</Text>
          <Text style={s.powerSub}>{active} of {total} devices active</Text>

          {/* Progress bar */}
          <View style={s.progressTrack}>
            <View style={[s.progressFill, { width: `${ratio * 100}%`, backgroundColor: barColor }]} />
          </View>

          {/* Mini stats row */}
          <View style={s.powerMiniRow}>
            <View style={s.powerMini}>
              <MaterialCommunityIcons name="lightning-bolt" size={11} color={colors.warning} />
              <Text style={s.powerMiniText}>{(active * 0.18).toFixed(1)} kW</Text>
            </View>
            <View style={s.powerMini}>
              <MaterialCommunityIcons name="leaf" size={11} color={colors.primary} />
              <Text style={s.powerMiniText}>Eco</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Bottom stat chips */}
      <View style={s.powerChips}>
        <View style={[s.powerChip, { backgroundColor: `${colors.status.ON}12` }]}>
          <View style={[s.powerChipDot, { backgroundColor: colors.status.ON }]} />
          <Text style={[s.powerChipText, { color: colors.status.ON }]}>{active} On</Text>
        </View>
        <View style={[s.powerChip, { backgroundColor: `${colors.status.OFF}12` }]}>
          <View style={[s.powerChipDot, { backgroundColor: colors.status.OFF }]} />
          <Text style={[s.powerChipText, { color: colors.status.OFF }]}>{total - active - errorCount - dcCount} Off</Text>
        </View>
        {errorCount > 0 && (
          <View style={[s.powerChip, { backgroundColor: `${colors.status.ERROR}12` }]}>
            <View style={[s.powerChipDot, { backgroundColor: colors.status.ERROR }]} />
            <Text style={[s.powerChipText, { color: colors.status.ERROR }]}>{errorCount} Err</Text>
          </View>
        )}
        {dcCount > 0 && (
          <View style={[s.powerChip, { backgroundColor: `${colors.status.DISCONNECTED}12` }]}>
            <View style={[s.powerChipDot, { backgroundColor: colors.status.DISCONNECTED }]} />
            <Text style={[s.powerChipText, { color: colors.status.DISCONNECTED }]}>{dcCount} DC</Text>
          </View>
        )}
      </View>
    </View>
  );
}

/* ──────────────────── Device Status Breakdown ──────────────────── */

function DeviceStatusBreakdown({ devices }) {
  const counts = useMemo(() => {
    const c = { ON: 0, OFF: 0, ERROR: 0, DISCONNECTED: 0 };
    devices.forEach(d => { if (c[d.status] !== undefined) c[d.status]++; });
    return c;
  }, [devices]);

  const total = devices.length || 1;
  const segs = [
    { count: counts.ON, color: colors.status.ON, label: 'Active', icon: 'check-circle' },
    { count: counts.OFF, color: colors.status.OFF, label: 'Standby', icon: 'power' },
    { count: counts.ERROR, color: colors.status.ERROR, label: 'Error', icon: 'alert-circle' },
    { count: counts.DISCONNECTED, color: colors.status.DISCONNECTED, label: 'Offline', icon: 'wifi-off' },
  ];

  return (
    <View style={s.statusCard}>
      <Text style={s.cardTitle}>Device Health</Text>

      {/* Bar */}
      <View style={s.statusBar}>
        {segs.map((seg, i) => {
          const pct = (seg.count / total) * 100;
          if (pct === 0) return null;
          return <View key={i} style={[s.statusSeg, { width: `${pct}%`, backgroundColor: seg.color }]} />;
        })}
      </View>

      {/* Legend grid */}
      <View style={s.statusGrid}>
        {segs.map((seg, i) => (
          <View key={i} style={s.statusGridItem}>
            <View style={[s.statusGridDot, { backgroundColor: seg.color }]} />
            <View>
              <Text style={s.statusGridCount}>{seg.count}</Text>
              <Text style={s.statusGridLabel}>{seg.label}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/* ──────────────────── Quick Scenes ──────────────────── */

function QuickScenes() {
  const scenes = [
    { icon: 'movie-open', label: 'Movie', color: colors.accent },
    { icon: 'weather-night', label: 'Sleep', color: colors.secondary },
    { icon: 'white-balance-sunny', label: 'Morning', color: colors.warning },
    { icon: 'exit-to-app', label: 'Away', color: colors.danger },
    { icon: 'party-popper', label: 'Party', color: colors.primary },
  ];

  return (
    <View style={s.section}>
      <SectionHeader title="Quick Scenes" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.sceneScroll}>
        {scenes.map((sc, i) => (
          <Pressable key={i} style={({ pressed }) => [s.sceneBtn, pressed && { transform: [{ scale: 0.92 }], opacity: 0.7 }]}>
            <View style={[s.sceneIcon, { backgroundColor: `${sc.color}15`, borderColor: `${sc.color}25` }]}>
              <MaterialCommunityIcons name={sc.icon} size={22} color={sc.color} />
            </View>
            <Text style={s.sceneLabel}>{sc.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

/* ──────────────────── Floor Overview ──────────────────── */

function FloorOverview({ floors, onPress }) {
  return (
    <View style={s.section}>
      <SectionHeader title="Floors" actionLabel="Manage" onPress={onPress} />
      <View style={s.floorList}>
        {floors.map((f, i) => {
          const ratio = f.deviceCount > 0 ? f.activeDevicesCount / f.deviceCount : 0;
          return (
            <Pressable
              key={f.id}
              style={({ pressed }) => [s.floorCard, pressed && { transform: [{ scale: 0.97 }] }]}
              onPress={onPress}
            >
              <View style={s.floorTop}>
                <View style={s.floorIcon}>
                  <MaterialCommunityIcons name="home-variant" size={18} color={colors.primary} />
                </View>
                <View style={s.floorInfo}>
                  <Text style={s.floorName}>{f.name}</Text>
                  <Text style={s.floorMeta}>{f.roomCount} rooms</Text>
                </View>
                <View style={s.floorRight}>
                  <Text style={s.floorActiveNum}>{f.activeDevicesCount}</Text>
                  <Text style={s.floorActiveLabel}>active</Text>
                </View>
              </View>
              <View style={s.floorBar}>
                <View style={[s.floorBarFill, { width: `${ratio * 100}%`, backgroundColor: ratio > 0.5 ? colors.primary : colors.textMuted }]} />
              </View>
              <Text style={s.floorDeviceCount}>{f.deviceCount} total devices</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/* ──────────────────── Control Center Grid ──────────────────── */

function ControlCenter({ router }) {
  const items = [
    { icon: 'layers-outline', label: 'Floors', route: '/floors', color: colors.primary },
    { icon: 'devices', label: 'Devices', route: '/devices', color: '#10b981' },
    { icon: 'video-outline', label: 'Cameras', route: '/cameras', color: colors.warning },
    { icon: 'clock-outline', label: 'Schedules', route: '/schedules', color: colors.accent },
    { icon: 'chart-bar', label: 'Reports', route: '/reports', color: colors.secondary },
    { icon: 'bell-outline', label: 'Alerts', route: '/notifications', color: colors.danger },
  ];

  return (
    <View style={s.section}>
      <SectionHeader title="Control Center" />
      <View style={s.controlGrid}>
        {items.map(a => (
          <Pressable
            key={a.label}
            style={({ pressed }) => [s.controlCard, pressed && { transform: [{ scale: 0.93 }], backgroundColor: colors.surfaceHighlight }]}
            onPress={() => router.push(a.route)}
          >
            <View style={[s.controlIcon, { backgroundColor: `${a.color}15` }]}>
              <MaterialCommunityIcons name={a.icon} size={22} color={a.color} />
            </View>
            <Text style={s.controlLabel}>{a.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/* ──────────────────── Safety Alerts ──────────────────── */

function SafetyAlerts({ alerts }) {
  if (!alerts || alerts.length === 0) return null;

  return (
    <View style={s.section}>
      <SectionHeader title="Safety Alerts" badge={alerts.length} />
      <View style={s.alertList}>
        {alerts.map(a => {
          const isHigh = a.severity === 'HIGH';
          const color = isHigh ? colors.danger : colors.warning;
          return (
            <View key={a.id} style={[s.alertCard, { borderLeftColor: color }]}>
              <View style={s.alertTop}>
                <View style={[s.alertDot, { backgroundColor: color }]} />
                <Text style={[s.alertSeverity, { color }]}>{a.severity}</Text>
                <Text style={s.alertTime}>{a.timestamp}</Text>
              </View>
              <Text style={s.alertTitle}>{a.title}</Text>
              <Text style={s.alertMsg}>{a.message}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* ──────────────────── Activity Feed ──────────────────── */

function ActivityFeed({ activities, onViewAll }) {
  const iconMap = { TOGGLE: 'power', SAFETY: 'shield-alert', STATUS: 'information', CONNECT: 'lan-connect' };
  const colorMap = { SAFETY: colors.danger, TOGGLE: colors.primary, CONNECT: colors.info, STATUS: colors.secondary };

  return (
    <View style={s.section}>
      <SectionHeader title="Recent Activity" actionLabel="View All" onPress={onViewAll} />
      <View style={s.activityCard}>
        {activities.map((a, i) => {
          const color = colorMap[a.type] || colors.textSecondary;
          return (
            <React.Fragment key={a.id}>
              <View style={s.activityRow}>
                <View style={[s.activityIcon, { backgroundColor: `${color}18` }]}>
                  <MaterialCommunityIcons name={iconMap[a.type] || 'bell'} size={14} color={color} />
                </View>
                <View style={s.activityInfo}>
                  <Text style={s.activityDevice}>{a.deviceName}</Text>
                  <Text style={s.activityAction}>{a.action}</Text>
                </View>
                <Text style={s.activityTime}>{a.timestamp}</Text>
              </View>
              {i < activities.length - 1 && <View style={s.activityDivider} />}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
}

/* ══════════════════════ MAIN DASHBOARD ══════════════════════ */

export default function DashboardScreen() {
  const router = useRouter();
  const { home } = useHomeContext();
  const { devices } = useDevices();
  const { user } = useAuth();
  const { floors: dbFloors } = useFloors();
  const { notifications } = useNotifications();

  const activeCount = devices.filter(d => d.status === 'ON').length;
  const errorCount = devices.filter(d => d.status === 'ERROR').length;
  const dcCount = devices.filter(d => d.status === 'DISCONNECTED').length;
  const homeName = home?.name || 'Smart Villa';
  const userName = user?.displayName || 'Resident';
  const floorsCount = home?.floorsCount || dbFloors.length || 2;
  const totalDevices = devices.length;

  const floorsSummary = dbFloors.map(f => ({
    id: f.id,
    name: f.name,
    roomCount: f.roomCount || 0,
    deviceCount: f.deviceCount || 0,
    activeDevicesCount: devices.filter(d => d.floorId === f.id && d.status === 'ON').length,
  }));

  const safetyAlerts = notifications
    .filter(n => n.type === 'SAFETY' || n.severity === 'HIGH' || n.severity === 'WARNING')
    .slice(0, 3)
    .map(n => ({
      id: n.id,
      title: n.title,
      message: n.message,
      severity: n.severity === 'HIGH' || n.severity === 'WARNING' ? n.severity : 'MEDIUM',
      timestamp: n.timestamp ? formatTimeAgo(n.timestamp) : 'just now',
    }));

  const recentActivity = notifications.slice(0, 5).map(n => ({
    id: n.id,
    type: n.type || 'STATUS',
    deviceName: n.deviceName || n.title || 'Device',
    action: n.action || n.message || 'Updated',
    timestamp: n.timestamp ? formatTimeAgo(n.timestamp) : 'just now',
  }));

  return (
    <ScreenContainer useSafeArea={false} padding={false}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ═══ Hero Header ═══ */}
        <View style={s.hero}>
          <View style={s.heroGlow} />
          <View style={s.heroTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.heroGreeting}>{getGreeting()},</Text>
              <Text style={s.heroName}>{userName}</Text>
              <View style={s.heroStatusRow}>
                <View style={s.heroStatusDot} />
                <Text style={s.heroStatusText}>System Online</Text>
              </View>
            </View>
            <LiveClock />
          </View>

          {/* Home info pills */}
          <View style={s.heroPills}>
            <View style={s.heroPill}>
              <MaterialCommunityIcons name="home" size={13} color={colors.primary} />
              <Text style={s.heroPillText}>{homeName}</Text>
            </View>
            <View style={s.heroPill}>
              <MaterialCommunityIcons name="layers" size={13} color={colors.secondary} />
              <Text style={s.heroPillText}>{floorsCount} Floors</Text>
            </View>
            <View style={s.heroPill}>
              <MaterialCommunityIcons name="devices" size={13} color={colors.accent} />
              <Text style={s.heroPillText}>{totalDevices} Devices</Text>
            </View>
          </View>
        </View>

        {/* ═══ Power Overview ═══ */}
        <PowerOverview active={activeCount} total={totalDevices} errorCount={errorCount} dcCount={dcCount} />

        {/* ═══ Device Health ═══ */}
        <DeviceStatusBreakdown devices={devices} />

        {/* ═══ Quick Scenes ═══ */}
        <QuickScenes />

        {/* ═══ Floor Overview ═══ */}
        <FloorOverview floors={floorsSummary} onPress={() => router.push('/floors')} />

        {/* ═══ Control Center ═══ */}
        <ControlCenter router={router} />

        {/* ═══ Safety Alerts ═══ */}
        <SafetyAlerts alerts={safetyAlerts} />

        {/* ═══ Activity Feed ═══ */}
        <ActivityFeed activities={recentActivity} onViewAll={() => router.push('/notifications')} />

        <View style={{ height: 40 }} />
      </ScrollView>
    </ScreenContainer>
  );
}

/* ══════════════════════ STYLES ══════════════════════ */

const s = StyleSheet.create({
  scroll: { paddingBottom: 20 },

  /* ── Hero ── */
  hero: {
    backgroundColor: '#0d1117',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute', top: -50, right: -50, width: 180, height: 180,
    borderRadius: 90, backgroundColor: 'rgba(0,255,136,0.06)',
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroGreeting: { color: colors.textSecondary, fontSize: 13, fontWeight: '500' },
  heroName: { color: colors.textPrimary, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 2 },
  heroStatusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 },
  heroStatusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  heroStatusText: { color: colors.primary, fontSize: 11, fontWeight: '600' },
  heroPills: { flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' },
  heroPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  heroPillText: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  clock: { flexDirection: 'row', alignItems: 'flex-start' },
  clockTime: { color: colors.textPrimary, fontSize: 34, fontWeight: '200', letterSpacing: -1 },
  clockMeta: { marginLeft: 4, marginTop: 4 },
  clockPeriod: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  clockDate: { color: colors.textMuted, fontSize: 10, fontWeight: '500' },

  /* ── Power Overview ── */
  powerCard: {
    backgroundColor: colors.surface, marginHorizontal: CARD_MARGIN, marginTop: 16,
    borderRadius: 20, padding: CARD_INNER + 2, borderWidth: 1, borderColor: colors.divider,
  },
  powerTop: { flexDirection: 'row', alignItems: 'center' },
  powerRing: {
    width: 82, height: 82, borderRadius: 41, borderWidth: 3,
    alignItems: 'center', justifyContent: 'center',
  },
  powerRingInner: {
    width: 66, height: 66, borderRadius: 33,
    alignItems: 'center', justifyContent: 'center',
  },
  powerRingNum: { fontSize: 20, fontWeight: '800', marginTop: 2 },
  powerRingLabel: { color: colors.textMuted, fontSize: 7, fontWeight: '700', letterSpacing: 1.5 },
  powerInfo: { flex: 1, marginLeft: 14 },
  powerTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
  powerSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  progressTrack: { height: 4, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 2, marginTop: 10, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  powerMiniRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  powerMini: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  powerMiniText: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  powerChips: {
    flexDirection: 'row', gap: 8, marginTop: 14, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: colors.divider, flexWrap: 'wrap',
  },
  powerChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  powerChipDot: { width: 6, height: 6, borderRadius: 3 },
  powerChipText: { fontSize: 11, fontWeight: '700' },

  /* ── Status Breakdown ── */
  statusCard: {
    backgroundColor: colors.surface, marginHorizontal: CARD_MARGIN, marginTop: 12,
    borderRadius: 16, padding: CARD_INNER + 2, borderWidth: 1, borderColor: colors.divider,
  },
  cardTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700', marginBottom: 10 },
  statusBar: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.04)' },
  statusSeg: { height: '100%' },
  statusGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  statusGridItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusGridDot: { width: 8, height: 8, borderRadius: 4 },
  statusGridCount: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  statusGridLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '500' },

  /* ── Sections ── */
  section: { marginTop: 24, paddingHorizontal: CARD_MARGIN },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { color: colors.textPrimary, fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },
  sectionBadge: {
    backgroundColor: colors.danger, minWidth: 20, height: 20, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6,
  },
  sectionBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  seeAll: { color: colors.primary, fontSize: 13, fontWeight: '600' },

  /* ── Scenes ── */
  sceneScroll: { gap: 14, marginTop: 12, paddingRight: 16 },
  sceneBtn: { alignItems: 'center', gap: 6 },
  sceneIcon: {
    width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
  },
  sceneLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },

  /* ── Floors ── */
  floorList: { gap: 10, marginTop: 12 },
  floorCard: {
    backgroundColor: colors.surface, borderRadius: 16, padding: CARD_INNER + 2,
    borderWidth: 1, borderColor: colors.divider,
  },
  floorTop: { flexDirection: 'row', alignItems: 'center' },
  floorIcon: {
    width: 38, height: 38, borderRadius: 11, backgroundColor: `${colors.primary}15`,
    alignItems: 'center', justifyContent: 'center',
  },
  floorInfo: { flex: 1, marginLeft: 12 },
  floorName: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  floorMeta: { color: colors.textMuted, fontSize: 12, marginTop: 1 },
  floorRight: { alignItems: 'flex-end' },
  floorActiveNum: { color: colors.primary, fontSize: 18, fontWeight: '800' },
  floorActiveLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '500' },
  floorBar: { height: 3, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 2, marginTop: 12, overflow: 'hidden' },
  floorBarFill: { height: '100%', borderRadius: 2 },
  floorDeviceCount: { color: colors.textMuted, fontSize: 11, fontWeight: '500', marginTop: 6 },

  /* ── Control Center ── */
  controlGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  controlCard: {
    width: (SCREEN_WIDTH - CARD_MARGIN * 2 - 20) / 3, backgroundColor: colors.surface,
    borderRadius: 16, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: colors.divider,
  },
  controlIcon: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  controlLabel: { color: colors.textPrimary, fontSize: 12, fontWeight: '600' },

  /* ── Alerts ── */
  alertList: { gap: 8, marginTop: 10 },
  alertCard: {
    backgroundColor: 'rgba(20,20,30,0.9)', borderRadius: 14, padding: CARD_INNER + 2,
    borderLeftWidth: 4, borderWidth: 1, borderColor: colors.divider,
  },
  alertTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  alertDot: { width: 7, height: 7, borderRadius: 4 },
  alertSeverity: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  alertTime: { marginLeft: 'auto', color: colors.textMuted, fontSize: 10 },
  alertTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  alertMsg: { color: colors.textSecondary, fontSize: 12, marginTop: 3, lineHeight: 17 },

  /* ── Activity ── */
  activityCard: {
    backgroundColor: colors.surface, borderRadius: 16, padding: CARD_INNER + 2,
    marginTop: 10, borderWidth: 1, borderColor: colors.divider,
  },
  activityRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  activityIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  activityInfo: { flex: 1, marginLeft: 12 },
  activityDevice: { color: colors.textPrimary, fontSize: 13, fontWeight: '600' },
  activityAction: { color: colors.textSecondary, fontSize: 11, marginTop: 1 },
  activityTime: { color: colors.textMuted, fontSize: 11 },
  activityDivider: { height: 1, backgroundColor: colors.divider, marginLeft: 44 },
});
