export const DEFAULT_FIELDS = [
  { id: "f-name", fieldKey: "name", label: "Full Name", fieldType: "text", required: true, options: [], sortOrder: 1, active: true, showInList: true },
  { id: "f-email", fieldKey: "email", label: "Email Address", fieldType: "email", required: true, options: [], sortOrder: 2, active: true, showInList: true },
  { id: "f-phone", fieldKey: "phone", label: "Phone Number", fieldType: "phone", required: false, options: [], sortOrder: 3, active: true, showInList: true },
  { id: "f-college", fieldKey: "college", label: "Club Name / Institution", fieldType: "text", required: false, options: [], sortOrder: 4, active: true, showInList: true },
  { id: "f-dept", fieldKey: "department", label: "Booking ID / Area Code", fieldType: "text", required: false, options: [], sortOrder: 5, active: true, showInList: true }
];

export function isFieldVisible(field, allFields, formValues) {
  if (!field.visibilityRules || !field.visibilityRules.rules || field.visibilityRules.rules.length === 0) return true;
  
  const evaluateRule = (rule) => {
    const parentField = allFields.find(f => f.fieldKey === rule.field);
    if (parentField && !isFieldVisible(parentField, allFields, formValues)) return false;

    const val = formValues[rule.field] ?? "";
    const strVal = String(val).toLowerCase();
    const ruleVal = String(rule.value || "").toLowerCase();
    
    switch (rule.operator) {
      case "equals": return strVal === ruleVal;
      case "not_equals": return strVal !== ruleVal;
      case "contains": return strVal.includes(ruleVal);
      case "gt": return Number(val) > Number(rule.value);
      case "lt": return Number(val) < Number(rule.value);
      case "empty": return val === "" || val === null || val === undefined || (Array.isArray(val) && val.length === 0);
      case "not_empty": return val !== "" && val !== null && val !== undefined && !(Array.isArray(val) && val.length === 0);
      default: return true;
    }
  };

  return field.visibilityRules.condition === "OR" 
    ? field.visibilityRules.rules.some(evaluateRule)
    : field.visibilityRules.rules.every(evaluateRule);
}

export function calculateFieldValue(calculation, values) {
  if (!calculation) return 0;
  try {
    const expr = calculation.replace(/{{(.*?)}}/g, (match, key) => {
      const val = values[key.trim()];
      return String(Number(val) || 0);
    });
    const sanitized = expr.replace(/[^0-9+\-*/(). ]/g, "");
    return new Function(`return ${sanitized}`)();
  } catch (e) {
    return 0;
  }
}
