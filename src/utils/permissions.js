export function hasPermission(currentUser, capability) {
  if (!currentUser) return false;

  const roles = Array.isArray(currentUser.role) ? currentUser.role : [currentUser.role].filter(Boolean);
  
  // Superadmins and globals bypass all checks
  if (roles.includes("superadmin") || currentUser.global) return true;

  const isCore = roles.includes("core");
  const mergedPerms = currentUser.merged_permissions || { hubs: {}, events: {} };
  const memHubPerms = mergedPerms.hubs?.members || [];
  const openSrcPerms = mergedPerms.hubs?.opensrc || [];

  switch (capability) {
    case "manage_tasks":
      return isCore || memHubPerms.includes("manage_tasks") || memHubPerms.includes("*");
    
    case "manage_meetings":
      return isCore || memHubPerms.includes("manage_meetings") || memHubPerms.includes("*");

    case "view_transfers":
    case "manage_transfers":
      return isCore || memHubPerms.includes("manage_transfers") || memHubPerms.includes("*");

    case "view_intake":
    case "manage_intake":
      return isCore || roles.includes("interviewer") || memHubPerms.includes("manage_intake") || memHubPerms.includes("*");

    case "manage_resources":
      return isCore || memHubPerms.includes("manage_resources") || memHubPerms.includes("*");

    case "access_superadmin":
      return false; // Explicitly requires superadmin or global (handled at top)

    case "access_opensrc":
      return isCore || openSrcPerms.length > 0;

    default:
      return false;
  }
}
