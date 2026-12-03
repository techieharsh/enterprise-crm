export type FieldErrors<T extends string = string> = Partial<Record<T, string>>;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^[+\d][\d\s\-().]{6,19}$/;
export const CARD_EXPIRY_REGEX = /^(0[1-9]|1[0-2])\/\d{2}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  const digits = trimmed.replace(/\D/g, '');
  return PHONE_REGEX.test(trimmed) && digits.length >= 7 && digits.length <= 15;
}

export function validateLoginForm(input: { email: string; password: string }): FieldErrors<'email' | 'password'> {
  const errors: FieldErrors<'email' | 'password'> = {};
  const email = input.email.trim();
  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!input.password || !input.password.trim()) {
    errors.password = 'Password is required.';
  } else if (input.password.length < 4) {
    errors.password = 'Password must be at least 4 characters.';
  }
  return errors;
}

export function validateChangePasswordForm(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): FieldErrors<'currentPassword' | 'newPassword' | 'confirmPassword'> {
  const errors: FieldErrors<'currentPassword' | 'newPassword' | 'confirmPassword'> = {};
  if (!input.currentPassword) {
    errors.currentPassword = 'Current password is required.';
  }
  if (!input.newPassword) {
    errors.newPassword = 'New password is required.';
  } else if (input.newPassword.length < 6) {
    errors.newPassword = 'New password must be at least 6 characters long.';
  } else if (input.currentPassword && input.currentPassword === input.newPassword) {
    errors.newPassword = 'New password must be different from your current password.';
  }
  if (!input.confirmPassword) {
    errors.confirmPassword = 'Please confirm your new password.';
  } else if (input.newPassword !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export function validateLeadForm(
  input: {
    title: string;
    company: string;
    contactName: string;
    email: string;
    phone?: string;
    source: string;
    status?: string;
    estimatedValue: string;
  },
  requireStatus = false
): FieldErrors<'title' | 'company' | 'contactName' | 'email' | 'phone' | 'source' | 'status' | 'estimatedValue'> {
  const errors: FieldErrors<'title' | 'company' | 'contactName' | 'email' | 'phone' | 'source' | 'status' | 'estimatedValue'> = {};

  if (!input.title.trim()) {
    errors.title = 'Lead title is required.';
  } else if (input.title.trim().length < 2) {
    errors.title = 'Lead title must be at least 2 characters.';
  }

  if (!input.company.trim()) {
    errors.company = 'Company name is required.';
  } else if (input.company.trim().length < 2) {
    errors.company = 'Company name must be at least 2 characters.';
  }

  if (!input.contactName.trim()) {
    errors.contactName = 'Contact name is required.';
  } else if (input.contactName.trim().length < 2) {
    errors.contactName = 'Contact name must be at least 2 characters.';
  }

  if (!input.email.trim()) {
    errors.email = 'Contact email is required.';
  } else if (!isValidEmail(input.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (input.phone && input.phone.trim() && !isValidPhone(input.phone)) {
    errors.phone = 'Please enter a valid phone number (7-15 digits).';
  }

  if (!input.source) {
    errors.source = 'Lead source is required.';
  }

  if (requireStatus && !input.status) {
    errors.status = 'Lead status is required.';
  }

  if (input.estimatedValue.trim() === '') {
    errors.estimatedValue = 'Estimated value is required.';
  } else {
    const val = Number(input.estimatedValue);
    if (Number.isNaN(val) || val < 0) {
      errors.estimatedValue = 'Estimated value must be 0 or greater.';
    }
  }

  return errors;
}

export function validateConvertLeadForm(input: {
  dealTitle: string;
  organizationName: string;
  value: string;
  dealType: string;
}): FieldErrors<'dealTitle' | 'organizationName' | 'value' | 'dealType'> {
  const errors: FieldErrors<'dealTitle' | 'organizationName' | 'value' | 'dealType'> = {};

  if (!input.dealTitle.trim()) {
    errors.dealTitle = 'Deal title is required.';
  } else if (input.dealTitle.trim().length < 2) {
    errors.dealTitle = 'Deal title must be at least 2 characters.';
  }

  if (!input.organizationName.trim()) {
    errors.organizationName = 'Client organization name is required.';
  } else if (input.organizationName.trim().length < 2) {
    errors.organizationName = 'Client organization name must be at least 2 characters.';
  }

  if (input.value.trim() === '') {
    errors.value = 'Deal value is required.';
  } else {
    const val = Number(input.value);
    if (Number.isNaN(val) || val < 0) {
      errors.value = 'Deal value must be 0 or greater.';
    }
  }

  if (!input.dealType) {
    errors.dealType = 'Deal type is required.';
  }

  return errors;
}

export function validateAccountForm(
  input: {
    name: string;
    industry: string;
    tier: string;
    revenue: string;
    city: string;
    contactName?: string;
    contactEmail?: string;
  },
  isCreate = true
): FieldErrors<'name' | 'industry' | 'tier' | 'revenue' | 'city' | 'contactName' | 'contactEmail'> {
  const errors: FieldErrors<'name' | 'industry' | 'tier' | 'revenue' | 'city' | 'contactName' | 'contactEmail'> = {};

  if (!input.name.trim()) {
    errors.name = 'Company name is required.';
  } else if (input.name.trim().length < 2) {
    errors.name = 'Company name must be at least 2 characters.';
  }

  if (!input.industry) {
    errors.industry = 'Industry is required.';
  }

  if (!input.tier) {
    errors.tier = 'Account tier is required.';
  }

  if (input.revenue.trim() === '') {
    errors.revenue = 'Annual revenue is required.';
  } else {
    const num = Number(input.revenue);
    if (Number.isNaN(num) || num < 0) {
      errors.revenue = 'Annual revenue cannot be negative.';
    }
  }

  if (!input.city.trim()) {
    errors.city = 'Headquarters city is required.';
  }

  if (isCreate) {
    const cName = (input.contactName || '').trim();
    const cEmail = (input.contactEmail || '').trim();
    if (cName && !cEmail) {
      errors.contactEmail = 'Contact email is required when contact name is provided.';
    } else if (cEmail && !isValidEmail(cEmail)) {
      errors.contactEmail = 'Please enter a valid contact work email.';
    }
    if (cEmail && !cName) {
      errors.contactName = 'Contact name is required when contact email is provided.';
    }
  }

  return errors;
}

export function validateCreateDealForm(input: {
  title: string;
  organizationId: string;
  stageId: string;
  value: string;
  dealType: string;
}): FieldErrors<'title' | 'organizationId' | 'stageId' | 'value' | 'dealType'> {
  const errors: FieldErrors<'title' | 'organizationId' | 'stageId' | 'value' | 'dealType'> = {};

  if (!input.title.trim()) {
    errors.title = 'Deal title is required.';
  } else if (input.title.trim().length < 3) {
    errors.title = 'Deal title must be at least 3 characters.';
  }

  if (!input.organizationId) {
    errors.organizationId = 'Please select a client organization.';
  }

  if (!input.stageId) {
    errors.stageId = 'Pipeline stage is required.';
  }

  if (input.value.trim() === '') {
    errors.value = 'Deal value is required.';
  } else {
    const num = Number(input.value);
    if (Number.isNaN(num) || num <= 0) {
      errors.value = 'Deal value must be greater than 0.';
    }
  }

  if (!input.dealType) {
    errors.dealType = 'Commercial deal type is required.';
  }

  return errors;
}

export function validateEditDealForm(input: {
  title: string;
  value: string;
  stageId: string;
  dealType: string;
}): FieldErrors<'title' | 'value' | 'stageId' | 'dealType'> {
  const errors: FieldErrors<'title' | 'value' | 'stageId' | 'dealType'> = {};

  if (!input.title.trim()) {
    errors.title = 'Deal title is required.';
  } else if (input.title.trim().length < 3) {
    errors.title = 'Deal title must be at least 3 characters.';
  }

  if (input.value.trim() === '') {
    errors.value = 'Contract amount is required.';
  } else {
    const num = Number(input.value);
    if (Number.isNaN(num) || num < 0) {
      errors.value = 'Contract amount cannot be negative.';
    }
  }

  if (!input.stageId) {
    errors.stageId = 'Pipeline stage is required.';
  }

  if (!input.dealType) {
    errors.dealType = 'Commercial deal type is required.';
  }

  return errors;
}

export function validateActivityForm(input: {
  type: string;
  duration: string;
  organizationId: string;
  subject: string;
  outcome: string;
}): FieldErrors<'type' | 'duration' | 'organizationId' | 'subject' | 'outcome'> {
  const errors: FieldErrors<'type' | 'duration' | 'organizationId' | 'subject' | 'outcome'> = {};

  if (!input.type) {
    errors.type = 'Channel type is required.';
  }

  if (input.duration.trim() === '') {
    errors.duration = 'Duration is required.';
  } else {
    const mins = Number(input.duration);
    if (Number.isNaN(mins) || mins < 1 || mins > 1440) {
      errors.duration = 'Duration must be between 1 and 1440 minutes.';
    }
  }

  if (!input.organizationId) {
    errors.organizationId = 'Please select a client organization.';
  }

  if (!input.subject.trim()) {
    errors.subject = 'Activity subject is required.';
  } else if (input.subject.trim().length < 3) {
    errors.subject = 'Subject must be at least 3 characters.';
  }

  if (!input.outcome) {
    errors.outcome = 'Call outcome is required.';
  }

  return errors;
}

export function validateProjectForm(input: {
  organizationId: string;
  name: string;
  billableType: string;
  budget: string;
  managerId: string;
  targetDate: string;
}): FieldErrors<'organizationId' | 'name' | 'billableType' | 'budget' | 'managerId' | 'targetDate'> {
  const errors: FieldErrors<'organizationId' | 'name' | 'billableType' | 'budget' | 'managerId' | 'targetDate'> = {};

  if (!input.organizationId) {
    errors.organizationId = 'Please select a client organization.';
  }

  if (!input.name.trim()) {
    errors.name = 'Project name is required.';
  } else if (input.name.trim().length < 3) {
    errors.name = 'Project name must be at least 3 characters.';
  }

  if (!input.billableType) {
    errors.billableType = 'Billing type is required.';
  }

  if (input.budget.trim() === '') {
    errors.budget = 'Project budget is required.';
  } else {
    const num = Number(input.budget);
    if (Number.isNaN(num) || num <= 0) {
      errors.budget = 'Project budget must be greater than 0.';
    }
  }

  if (!input.managerId) {
    errors.managerId = 'Please select a project manager.';
  }

  if (!input.targetDate) {
    errors.targetDate = 'Target date is required.';
  } else if (Number.isNaN(Date.parse(input.targetDate))) {
    errors.targetDate = 'Please enter a valid target date.';
  }

  return errors;
}

export function validateContractForm(input: {
  docType: string;
  value: string;
  organizationId: string;
  title: string;
  content: string;
}): FieldErrors<'docType' | 'value' | 'organizationId' | 'title' | 'content'> {
  const errors: FieldErrors<'docType' | 'value' | 'organizationId' | 'title' | 'content'> = {};

  if (!input.docType) {
    errors.docType = 'Document type is required.';
  }

  if (input.value.trim() === '') {
    errors.value = 'Value is required (enter 0 if none).';
  } else {
    const num = Number(input.value);
    if (Number.isNaN(num) || num < 0) {
      errors.value = 'Document value cannot be negative.';
    }
  }

  if (!input.organizationId) {
    errors.organizationId = 'Please select a target client organization.';
  }

  if (!input.title.trim()) {
    errors.title = 'Document title is required.';
  } else if (input.title.trim().length < 3) {
    errors.title = 'Document title must be at least 3 characters.';
  }

  if (!input.content.trim()) {
    errors.content = 'Document terms or declaration are required.';
  } else if (input.content.trim().length < 10) {
    errors.content = 'Please provide at least 10 characters for terms or declaration.';
  }

  return errors;
}

export function validateSignContractForm(input: {
  signerName: string;
  legalAgreementChecked: boolean;
}): FieldErrors<'signerName' | 'legalAgreementChecked'> {
  const errors: FieldErrors<'signerName' | 'legalAgreementChecked'> = {};

  if (!input.signerName.trim()) {
    errors.signerName = 'Signer legal name is required.';
  } else if (input.signerName.trim().length < 2) {
    errors.signerName = 'Signer legal name must be at least 2 characters.';
  }

  if (!input.legalAgreementChecked) {
    errors.legalAgreementChecked = 'You must certify authorization before signing.';
  }

  return errors;
}

export function validateInvoiceForm(input: {
  organizationId: string;
  description: string;
  amount: string;
  frequency: string;
}): FieldErrors<'organizationId' | 'description' | 'amount' | 'frequency'> {
  const errors: FieldErrors<'organizationId' | 'description' | 'amount' | 'frequency'> = {};

  if (!input.organizationId) {
    errors.organizationId = 'Please select a client organization.';
  }

  if (!input.description.trim()) {
    errors.description = 'Invoice description is required.';
  } else if (input.description.trim().length < 3) {
    errors.description = 'Invoice description must be at least 3 characters.';
  }

  if (input.amount.trim() === '') {
    errors.amount = 'Subtotal amount is required.';
  } else {
    const num = Number(input.amount);
    if (Number.isNaN(num) || num <= 0) {
      errors.amount = 'Subtotal amount must be greater than 0.';
    }
  }

  if (!input.frequency) {
    errors.frequency = 'Billing frequency is required.';
  }

  return errors;
}

export function validateEmployeeForm(input: {
  name: string;
  email: string;
  department: string;
  role: string;
  phone?: string;
}): FieldErrors<'name' | 'email' | 'department' | 'role' | 'phone'> {
  const errors: FieldErrors<'name' | 'email' | 'department' | 'role' | 'phone'> = {};

  if (!input.name.trim()) {
    errors.name = 'Employee full name is required.';
  } else if (input.name.trim().length < 2) {
    errors.name = 'Employee full name must be at least 2 characters.';
  }

  if (!input.email.trim()) {
    errors.email = 'Work email address is required.';
  } else if (!isValidEmail(input.email)) {
    errors.email = 'Please enter a valid work email address.';
  }

  if (!input.department) {
    errors.department = 'Department is required.';
  }

  if (!input.role) {
    errors.role = 'Assigned role is required.';
  }

  if (input.phone && input.phone.trim() && !isValidPhone(input.phone)) {
    errors.phone = 'Please enter a valid phone number (7-15 digits).';
  }

  return errors;
}

export function validateStripePaymentForm(input: {
  cardholderName: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvc: string;
}): FieldErrors<'cardholderName' | 'cardNumber' | 'cardExpiry' | 'cardCvc'> {
  const errors: FieldErrors<'cardholderName' | 'cardNumber' | 'cardExpiry' | 'cardCvc'> = {};

  if (!input.cardholderName.trim()) {
    errors.cardholderName = 'Cardholder name is required.';
  } else if (input.cardholderName.trim().length < 2) {
    errors.cardholderName = 'Please enter the full cardholder name.';
  }

  const cardTrimmed = input.cardNumber.trim();
  const digitsOnly = cardTrimmed.replace(/[\s-]/g, '');
  const isMaskedTestCard = /^4242[\s•*]+\d{4}$/.test(cardTrimmed);
  if (!cardTrimmed) {
    errors.cardNumber = 'Card number is required.';
  } else if (!isMaskedTestCard && !/^\d{13,19}$/.test(digitsOnly)) {
    errors.cardNumber = 'Please enter a valid 13-19 digit card number.';
  }

  if (!input.cardExpiry.trim()) {
    errors.cardExpiry = 'Expiry date is required.';
  } else if (!CARD_EXPIRY_REGEX.test(input.cardExpiry.trim())) {
    errors.cardExpiry = 'Use MM/YY format (e.g. 12/28).';
  }

  if (!input.cardCvc.trim()) {
    errors.cardCvc = 'CVC is required.';
  } else if (!/^\d{3,4}$/.test(input.cardCvc.trim())) {
    errors.cardCvc = 'CVC must be 3 or 4 digits.';
  }

  return errors;
}

export function validateTicketForm(input: {
  organizationId?: string;
  subject: string;
  priority: string;
  category?: string;
  description: string;
}, requireOrg = true): FieldErrors<'organizationId' | 'subject' | 'priority' | 'category' | 'description'> {
  const errors: FieldErrors<'organizationId' | 'subject' | 'priority' | 'category' | 'description'> = {};
  if (requireOrg && !input.organizationId) {
    errors.organizationId = 'Please select a client organization.';
  }
  if (!input.subject.trim() || input.subject.trim().length < 3) {
    errors.subject = 'Subject is required (minimum 3 characters).';
  }
  if (!input.priority) {
    errors.priority = 'Priority is required.';
  }
  if (requireOrg && !input.category) {
    errors.category = 'Category is required.';
  }
  if (!input.description.trim() || input.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters.';
  }
  return errors;
}

export function validateTimesheetForm(input: {
  taskId: string;
  userId: string;
  hours: string;
  hourlyRate: string;
  description: string;
}): FieldErrors<'taskId' | 'userId' | 'hours' | 'hourlyRate' | 'description'> {
  const errors: FieldErrors<'taskId' | 'userId' | 'hours' | 'hourlyRate' | 'description'> = {};
  if (!input.taskId) {
    errors.taskId = 'Please select a project and task.';
  }
  if (!input.userId) {
    errors.userId = 'Please select a staff member.';
  }
  const hrs = Number(input.hours);
  if (input.hours.trim() === '' || Number.isNaN(hrs) || hrs <= 0 || hrs > 24) {
    errors.hours = 'Hours spent must be between 0.5 and 24.';
  }
  const rate = Number(input.hourlyRate);
  if (input.hourlyRate.trim() === '' || Number.isNaN(rate) || rate < 0) {
    errors.hourlyRate = 'Billing rate must be 0 or greater.';
  }
  if (!input.description.trim() || input.description.trim().length < 3) {
    errors.description = 'Work description is required (minimum 3 characters).';
  }
  return errors;
}

export function validateCampaignForm(input: {
  name: string;
  firstStepDelay: string;
}): FieldErrors<'name' | 'firstStepDelay'> {
  const errors: FieldErrors<'name' | 'firstStepDelay'> = {};
  if (!input.name.trim() || input.name.trim().length < 3) {
    errors.name = 'Campaign name is required (minimum 3 characters).';
  }
  if (input.firstStepDelay.trim() !== '') {
    const delay = Number(input.firstStepDelay);
    if (Number.isNaN(delay) || delay < 0) {
      errors.firstStepDelay = 'Delay days cannot be negative.';
    }
  }
  return errors;
}

export function validateWorkflowForm(input: {
  name: string;
  triggerEvent: string;
  actionType: string;
}): FieldErrors<'name' | 'triggerEvent' | 'actionType'> {
  const errors: FieldErrors<'name' | 'triggerEvent' | 'actionType'> = {};
  if (!input.name.trim() || input.name.trim().length < 3) {
    errors.name = 'Rule name is required (minimum 3 characters).';
  }
  if (!input.triggerEvent) {
    errors.triggerEvent = 'Trigger event is required.';
  }
  if (!input.actionType) {
    errors.actionType = 'Automatic action is required.';
  }
  return errors;
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}
