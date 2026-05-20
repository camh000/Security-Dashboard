function iso(daysAgo: number, hoursOffset = 0): string {
  return new Date(Date.now() - daysAgo * 86400_000 - hoursOffset * 3600_000).toISOString();
}

const TITLES = [
  "Multiple failed sign-ins followed by success",
  "Impossible travel activity",
  "Suspicious inbox forwarding rule",
  "Sign-in from anonymizing IP",
  "Mass file deletion in OneDrive",
  "Unusual external user invitation",
  "Brute force attempt against guest user",
  "Service principal granted high-privilege role",
  "Risky sign-in followed by data download",
  "Atypical travel from new country",
  "Suspicious PowerShell execution",
  "Token replay detected",
  "Malware infected device sign-in",
  "Anomalous OAuth consent grant",
  "Conditional Access bypass attempt",
  "Unusual volume of audit log queries",
  "Privileged role activation outside business hours",
];

const SEVERITIES = ["High", "Medium", "Medium", "Low", "Informational", "High", "Medium"];
const STATUSES = ["New", "Active", "New", "Closed", "Active", "New", "Active"];
const OWNERS = ["soc-tier1@contoso.com", "soc-tier2@contoso.com", null, "ir-lead@contoso.com", null];
const TACTICS = [
  ["InitialAccess"],
  ["InitialAccess", "DefenseEvasion"],
  ["Persistence"],
  ["CredentialAccess"],
  ["Exfiltration"],
  ["LateralMovement"],
  ["PrivilegeEscalation"],
];

const incidents = TITLES.map((title, i) => ({
  id: `/subscriptions/sub-1/resourceGroups/rg-1/providers/Microsoft.OperationalInsights/workspaces/ws-1/providers/Microsoft.SecurityInsights/incidents/inc-${i + 1}`,
  name: `inc-${i + 1}`,
  type: "Microsoft.SecurityInsights/Incidents",
  etag: `"${(i + 1).toString().padStart(8, "0")}"`,
  properties: {
    incidentNumber: 1000 + i,
    title,
    description: `${title} detected at ${iso(0, i)}`,
    severity: SEVERITIES[i % SEVERITIES.length],
    status: STATUSES[i % STATUSES.length],
    classification: "Undetermined",
    owner:
      OWNERS[i % OWNERS.length] === null
        ? { assignedTo: null, email: null, objectId: null, userPrincipalName: null }
        : {
            assignedTo: OWNERS[i % OWNERS.length],
            email: OWNERS[i % OWNERS.length],
            objectId: null,
            userPrincipalName: OWNERS[i % OWNERS.length],
          },
    createdTimeUtc: iso(Math.floor(i / 3), i * 2),
    lastModifiedTimeUtc: iso(Math.floor(i / 5), i),
    firstActivityTimeUtc: iso(Math.floor(i / 3), i * 2 + 1),
    lastActivityTimeUtc: iso(Math.floor(i / 5), i),
    additionalData: {
      alertsCount: (i % 5) + 1,
      bookmarksCount: 0,
      commentsCount: i % 3,
      alertProductNames: ["Microsoft Sentinel", "Azure AD Identity Protection", "Microsoft Defender for Cloud"].slice(
        0,
        ((i + 1) % 3) + 1,
      ),
      tactics: TACTICS[i % TACTICS.length],
    },
    labels: i % 4 === 0 ? [{ labelName: "ATT&CK", labelType: "User" }] : [],
  },
}));

function alertsForIncident(id: string) {
  const idx = Math.max(0, incidents.findIndex((x) => x.name === id || x.id === id));
  const count = incidents[idx]?.properties.additionalData.alertsCount ?? 2;
  return Array.from({ length: count }).map((_, i) => ({
    id: `${incidents[idx]?.id ?? id}/alerts/alert-${i + 1}`,
    name: `alert-${idx + 1}-${i + 1}`,
    type: "Microsoft.SecurityInsights/Alerts",
    properties: {
      alertDisplayName: `${incidents[idx]?.properties.title ?? "Alert"} — signal ${i + 1}`,
      severity: incidents[idx]?.properties.severity ?? "Medium",
      status: "New",
      startTimeUtc: iso(0, idx * 2 + i),
      endTimeUtc: iso(0, idx * 2 + i - 1),
      tactics: incidents[idx]?.properties.additionalData.tactics ?? [],
      productName: "Microsoft Sentinel",
      vendorName: "Microsoft",
      description: `Signal ${i + 1} contributing to incident ${incidents[idx]?.properties.incidentNumber}.`,
    },
  }));
}

export const mockSentinel = {
  incidents: async (_opts?: { top?: number }) => incidents,
  incident: async (id: string) =>
    incidents.find((x) => x.name === id || x.id === id) ?? null,
  incidentAlerts: async (id: string) => alertsForIncident(id),
};
