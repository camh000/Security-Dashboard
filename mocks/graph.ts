function isoOffset(daysAgo: number, jitterHours = 0): string {
  const d = new Date(Date.now() - daysAgo * 86400_000 - jitterHours * 3600_000);
  return d.toISOString();
}

const NAMES = [
  ["Alex Morgan", "alex.morgan"],
  ["Priya Patel", "priya.patel"],
  ["Jordan Lee", "jordan.lee"],
  ["Sam Rivera", "sam.rivera"],
  ["Riley Chen", "riley.chen"],
  ["Morgan O'Brien", "morgan.obrien"],
  ["Taylor Singh", "taylor.singh"],
  ["Casey Nakamura", "casey.nakamura"],
  ["Avery Thompson", "avery.thompson"],
  ["Quinn Mahoney", "quinn.mahoney"],
  ["Dakota Hughes", "dakota.hughes"],
  ["Robin Park", "robin.park"],
  ["Skyler Wilson", "skyler.wilson"],
  ["Bailey Adams", "bailey.adams"],
  ["Cameron Hall", "cameron.hall"],
  ["Drew Bennett", "drew.bennett"],
  ["Emery Carter", "emery.carter"],
  ["Finley Walsh", "finley.walsh"],
  ["Harper King", "harper.king"],
  ["Indigo Reyes", "indigo.reyes"],
  ["Jamie Foster", "jamie.foster"],
  ["Kai Mitchell"   , "kai.mitchell"],
  ["Logan Rivera", "logan.rivera"],
  ["Mason Brooks", "mason.brooks"],
  ["Nova Patel", "nova.patel"],
  ["Oakley Stone", "oakley.stone"],
  ["Parker Diaz", "parker.diaz"],
  ["Reese Lin", "reese.lin"],
  ["Sage Vargas", "sage.vargas"],
  ["Tatum Cole", "tatum.cole"],
];

const DEPTS = ["Engineering", "Security", "IT Operations", "Finance", "HR", "Marketing", "Sales"];
const TITLES = ["Engineer", "Senior Engineer", "Analyst", "Manager", "Director", "Specialist"];

function userId(idx: number) {
  return `00000000-0000-0000-0000-${String(idx).padStart(12, "0")}`;
}

const USERS = NAMES.map(([displayName, alias], i) => ({
  id: userId(i + 1),
  displayName,
  userPrincipalName: `${alias}@contoso.onmicrosoft.com`,
  mail: `${alias}@contoso.onmicrosoft.com`,
  accountEnabled: i % 13 !== 0,
  createdDateTime: isoOffset(180 + i * 7),
  userType: i % 10 === 0 ? "Guest" : "Member",
  jobTitle: TITLES[i % TITLES.length],
  department: DEPTS[i % DEPTS.length],
}));

const GROUPS = [
  { id: "g-1", name: "All Employees", desc: "All full-time staff", sec: true, types: [] },
  { id: "g-2", name: "Engineering", desc: "Engineering org", sec: true, types: [] },
  { id: "g-3", name: "Security Admins", desc: "Tier-0 security operators", sec: true, types: [] },
  { id: "g-4", name: "M365 E5 Licensed", desc: "License group", sec: false, types: ["Unified"] },
  { id: "g-5", name: "VPN Users", desc: "Allowed VPN access", sec: true, types: [] },
  { id: "g-6", name: "Finance", desc: "Finance org", sec: true, types: [] },
  { id: "g-7", name: "Conditional Access Exclusions", desc: "Break-glass + service accts", sec: true, types: [] },
].map((g) => ({
  id: g.id,
  displayName: g.name,
  description: g.desc,
  securityEnabled: g.sec,
  mailEnabled: !g.sec,
  groupTypes: g.types,
  createdDateTime: isoOffset(400),
}));

const ROLES = [
  { id: "r-1", displayName: "Global Administrator", description: "Manages all aspects of Microsoft Entra ID and Microsoft services.", memberCount: 3 },
  { id: "r-2", displayName: "Security Administrator", description: "Manages security features.", memberCount: 5 },
  { id: "r-3", displayName: "Security Reader", description: "Reads security information.", memberCount: 9 },
  { id: "r-4", displayName: "Conditional Access Administrator", description: "Manages Conditional Access policies.", memberCount: 4 },
  { id: "r-5", displayName: "User Administrator", description: "Creates/manages users and groups.", memberCount: 6 },
  { id: "r-6", displayName: "Exchange Administrator", description: "Manages Exchange Online.", memberCount: 2 },
  { id: "r-7", displayName: "Privileged Role Administrator", description: "Manages role assignments.", memberCount: 2 },
].map((r) => ({
  ...r,
  members: USERS.slice(0, r.memberCount).map((u) => ({
    id: u.id,
    displayName: u.displayName,
    userPrincipalName: u.userPrincipalName,
  })),
}));

const APPS = {
  applications: [
    { id: "a-1", appId: "11111111-aaaa-bbbb-cccc-111111111111", displayName: "Contoso Web", createdDateTime: isoOffset(420), signInAudience: "AzureADMyOrg", publisherDomain: "contoso.com" },
    { id: "a-2", appId: "22222222-aaaa-bbbb-cccc-222222222222", displayName: "Salesforce SSO", createdDateTime: isoOffset(380), signInAudience: "AzureADMultipleOrgs", publisherDomain: "salesforce.com" },
    { id: "a-3", appId: "33333333-aaaa-bbbb-cccc-333333333333", displayName: "GitHub Enterprise", createdDateTime: isoOffset(300), signInAudience: "AzureADMyOrg", publisherDomain: "github.com" },
    { id: "a-4", appId: "44444444-aaaa-bbbb-cccc-444444444444", displayName: "Datadog", createdDateTime: isoOffset(220), signInAudience: "AzureADMyOrg", publisherDomain: "datadoghq.com" },
    { id: "a-5", appId: "55555555-aaaa-bbbb-cccc-555555555555", displayName: "Sentinel Dashboard (dev)", createdDateTime: isoOffset(2), signInAudience: "AzureADMyOrg", publisherDomain: "contoso.onmicrosoft.com" },
    { id: "a-6", appId: "66666666-aaaa-bbbb-cccc-666666666666", displayName: "Legacy PowerBI Report Server", createdDateTime: isoOffset(900), signInAudience: "AzureADMyOrg", publisherDomain: "contoso.com" },
  ],
  servicePrincipals: [
    { id: "sp-1", appId: "11111111-aaaa-bbbb-cccc-111111111111", displayName: "Contoso Web", servicePrincipalType: "Application", appOwnerOrganizationId: "tenant-1" },
    { id: "sp-2", appId: "22222222-aaaa-bbbb-cccc-222222222222", displayName: "Salesforce SSO", servicePrincipalType: "Application", appOwnerOrganizationId: "tenant-2" },
    { id: "sp-3", appId: "33333333-aaaa-bbbb-cccc-333333333333", displayName: "GitHub Enterprise", servicePrincipalType: "Application", appOwnerOrganizationId: "tenant-1" },
    { id: "sp-4", appId: "44444444-aaaa-bbbb-cccc-444444444444", displayName: "Datadog", servicePrincipalType: "Application", appOwnerOrganizationId: "tenant-1" },
    { id: "sp-5", appId: "55555555-aaaa-bbbb-cccc-555555555555", displayName: "Sentinel Dashboard (dev)", servicePrincipalType: "Application", appOwnerOrganizationId: "tenant-1" },
  ],
};

const MFA = USERS.map((u, i) => ({
  id: u.id,
  userPrincipalName: u.userPrincipalName,
  userDisplayName: u.displayName,
  isMfaRegistered: i % 7 !== 0,
  isMfaCapable: i % 11 !== 0,
  isPasswordlessCapable: i % 9 === 0,
  isAdmin: i < 7,
  methodsRegistered:
    i % 7 === 0 ? [] : i % 3 === 0 ? ["microsoftAuthenticatorPush", "sms"] : ["microsoftAuthenticatorPush"],
  defaultMfaMethod: i % 7 === 0 ? "none" : i % 3 === 0 ? "microsoftAuthenticatorPush" : "sms",
  lastUpdatedDateTime: isoOffset(2, i),
}));

const RISKY_USERS = USERS.slice(0, 8).map((u, i) => ({
  id: u.id,
  userDisplayName: u.displayName,
  userPrincipalName: u.userPrincipalName,
  riskLevel: ["high", "medium", "low", "medium", "high", "low", "medium", "low"][i],
  riskState: ["atRisk", "atRisk", "remediated", "atRisk", "atRisk", "dismissed", "atRisk", "atRisk"][i],
  riskDetail: "none",
  riskLastUpdatedDateTime: isoOffset(0, i * 3),
}));

const RISK_DETECTIONS = [
  { type: "unfamiliarFeatures", level: "medium", ip: "203.0.113.7", loc: "Mexico City, MX" },
  { type: "impossibleTravel", level: "high", ip: "198.51.100.42", loc: "Lagos, NG" },
  { type: "anonymizedIPAddress", level: "low", ip: "192.0.2.13", loc: "Tor Exit" },
  { type: "impossibleTravel", level: "high", ip: "203.0.113.99", loc: "Singapore, SG" },
  { type: "malwareInfectedIPAddress", level: "medium", ip: "192.0.2.99", loc: "Berlin, DE" },
  { type: "suspiciousIPAddress", level: "medium", ip: "198.51.100.7", loc: "Moscow, RU" },
  { type: "leakedCredentials", level: "high", ip: "198.51.100.18", loc: "—" },
  { type: "impossibleTravel", level: "high", ip: "203.0.113.51", loc: "Sao Paulo, BR" },
].map((d, i) => ({
  id: `rd-${i + 1}`,
  riskEventType: d.type,
  riskLevel: d.level,
  riskState: "atRisk",
  ipAddress: d.ip,
  location: { city: d.loc.split(",")[0], countryOrRegion: (d.loc.split(",")[1] ?? "").trim() },
  detectedDateTime: isoOffset(0, i * 2),
  userId: USERS[i % USERS.length].id,
  userPrincipalName: USERS[i % USERS.length].userPrincipalName,
  userDisplayName: USERS[i % USERS.length].displayName,
}));

const SIGNIN_LOCATIONS = [
  { city: "Seattle", countryOrRegion: "US", ip: "13.107.42.5" },
  { city: "Austin", countryOrRegion: "US", ip: "13.107.42.6" },
  { city: "London", countryOrRegion: "GB", ip: "20.50.2.45" },
  { city: "Berlin", countryOrRegion: "DE", ip: "20.61.5.12" },
  { city: "Sydney", countryOrRegion: "AU", ip: "20.92.3.4" },
  { city: "Tokyo", countryOrRegion: "JP", ip: "20.43.65.7" },
  { city: "São Paulo", countryOrRegion: "BR", ip: "20.226.5.3" },
  { city: "Lagos", countryOrRegion: "NG", ip: "198.51.100.42" },
];
const APP_NAMES = ["Office 365 Exchange Online", "Microsoft Teams", "Azure Portal", "GitHub Enterprise", "Salesforce SSO", "Datadog"];
const RESULT_TYPES = [
  { code: 0, msg: "Success" },
  { code: 0, msg: "Success" },
  { code: 0, msg: "Success" },
  { code: 50126, msg: "Invalid username or password" },
  { code: 50053, msg: "Account is locked" },
  { code: 50158, msg: "Conditional Access policy requires MFA" },
  { code: 50074, msg: "User did not pass MFA" },
  { code: 530031, msg: "Sign-in blocked by Conditional Access" },
];

function buildSignins(hours: number, top: number) {
  const out: any[] = [];
  const buckets = Math.min(top, hours * 6);
  for (let i = 0; i < buckets; i++) {
    const u = USERS[i % USERS.length];
    const loc = SIGNIN_LOCATIONS[i % SIGNIN_LOCATIONS.length];
    const rt = RESULT_TYPES[i % RESULT_TYPES.length];
    const minutesAgo = Math.floor((i / buckets) * hours * 60) + (i % 5);
    out.push({
      id: `signin-${i + 1}`,
      createdDateTime: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
      userPrincipalName: u.userPrincipalName,
      userDisplayName: u.displayName,
      userId: u.id,
      appDisplayName: APP_NAMES[i % APP_NAMES.length],
      ipAddress: loc.ip,
      location: { city: loc.city, countryOrRegion: loc.countryOrRegion },
      status: { errorCode: rt.code, failureReason: rt.code === 0 ? null : rt.msg },
      conditionalAccessStatus: rt.code === 530031 ? "failure" : "success",
      riskLevelDuringSignIn: i % 13 === 0 ? "high" : i % 7 === 0 ? "medium" : "none",
      clientAppUsed: i % 4 === 0 ? "Browser" : "Mobile Apps and Desktop clients",
      deviceDetail: { operatingSystem: ["Windows 11", "macOS", "iOS", "Android", "Linux"][i % 5] },
    });
  }
  return out;
}

const AUDIT_CATEGORIES = [
  "UserManagement",
  "GroupManagement",
  "ApplicationManagement",
  "RoleManagement",
  "DirectoryManagement",
  "PolicyManagement",
];
const AUDIT_ACTIVITIES = [
  "Add user",
  "Update user",
  "Delete user",
  "Add member to role",
  "Remove member from role",
  "Update application",
  "Add application",
  "Update conditional access policy",
  "Reset user password",
  "Disable account",
];

function buildAudit(hours: number, top: number) {
  const out: any[] = [];
  const buckets = Math.min(top, hours * 2);
  for (let i = 0; i < buckets; i++) {
    const u = USERS[i % USERS.length];
    const target = USERS[(i + 7) % USERS.length];
    const minutesAgo = Math.floor((i / buckets) * hours * 60) + (i % 7);
    out.push({
      id: `audit-${i + 1}`,
      activityDateTime: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
      activityDisplayName: AUDIT_ACTIVITIES[i % AUDIT_ACTIVITIES.length],
      category: AUDIT_CATEGORIES[i % AUDIT_CATEGORIES.length],
      result: i % 11 === 0 ? "failure" : "success",
      initiatedBy: {
        user: { id: u.id, userPrincipalName: u.userPrincipalName, displayName: u.displayName },
      },
      targetResources: [
        { id: target.id, displayName: target.displayName, type: "User", userPrincipalName: target.userPrincipalName },
      ],
    });
  }
  return out;
}

export const mockGraph = {
  users: async () => USERS,
  groups: async () => GROUPS,
  roles: async () => ROLES,
  apps: async () => APPS,
  mfa: async () => MFA,
  riskyUsers: async () => RISKY_USERS,
  riskDetections: async (eventType?: string) =>
    eventType ? RISK_DETECTIONS.filter((d) => d.riskEventType === eventType) : RISK_DETECTIONS,
  signins: async (opts?: { hours?: number; top?: number }) =>
    buildSignins(opts?.hours ?? 24, opts?.top ?? 200),
  audit: async (opts?: { hours?: number; top?: number }) =>
    buildAudit(opts?.hours ?? 72, opts?.top ?? 200),
};
