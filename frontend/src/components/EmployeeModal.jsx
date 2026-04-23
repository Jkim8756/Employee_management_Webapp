import { useState, useEffect } from "react";
import { X } from "lucide-react";

const DEFAULT_DEPARTMENTS = [
  "Engineering",
  "Product",
  "Design",
  "Marketing",
  "Sales",
  "Finance",
  "Human Resources",
  "Operations",
  "Legal",
  "Customer Support",
];

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  department: "",
  job_title: "",
  hire_date: "",
  salary: "",
  status: "active",
};

function validate(fields) {
  const errors = {};
  if (!fields.name.trim()) errors.name = "Name is required.";
  if (!fields.email.trim()) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!fields.department.trim()) errors.department = "Department is required.";
  if (!fields.job_title.trim()) errors.job_title = "Job title is required.";
  if (!fields.hire_date) errors.hire_date = "Hire date is required.";
  if (!fields.salary && fields.salary !== 0) {
    errors.salary = "Salary is required.";
  } else if (isNaN(Number(fields.salary)) || Number(fields.salary) < 0) {
    errors.salary = "Salary must be a non-negative number.";
  }
  return errors;
}

function FieldError({ message }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-red-500">{message}</p>;
}

/**
 * Add / Edit employee modal.
 * Pass `employee` (existing record) for edit mode, or null for add mode.
 */
export default function EmployeeModal({
  employee,
  departments,
  onSave,
  onClose,
  saving,
  saveError,
}) {
  const isEdit = Boolean(employee);
  // Merge API departments with defaults, deduplicating and keeping sort order
  const allDepartments = [
    ...new Set([...DEFAULT_DEPARTMENTS, ...(departments ?? [])]),
  ].sort();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  // Populate form when editing
  useEffect(() => {
    if (employee) {
      setForm({
        name: employee.name ?? "",
        email: employee.email ?? "",
        phone: employee.phone ?? "",
        department: employee.department ?? "",
        job_title: employee.job_title ?? "",
        hire_date: employee.hire_date ?? "",
        salary: employee.salary != null ? String(employee.salary) : "",
        status: employee.status ?? "active",
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [employee]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear the field's error on change
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      department: form.department.trim(),
      job_title: form.job_title.trim(),
      hire_date: form.hire_date,
      salary: Number(form.salary),
      status: form.status,
    };

    onSave(payload);
  }

  // Close on backdrop click
  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  const inputClass =
    "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 id="modal-title" className="text-lg font-semibold text-gray-900">
            {isEdit ? "Edit Employee" : "Add Employee"}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-400 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable body */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="overflow-y-auto px-6 py-5 flex-1"
        >
          {/* API-level save error */}
          {saveError && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
              {saveError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Name */}
            <div className="sm:col-span-2">
              <label htmlFor="name" className={labelClass}>
                Name <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                className={inputClass}
                autoFocus
              />
              <FieldError message={errors.name} />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className={labelClass}>
                Email <span className="text-red-500">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                className={inputClass}
              />
              <FieldError message={errors.email} />
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className={labelClass}>
                Phone
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            {/* Department */}
            <div>
              <label htmlFor="department" className={labelClass}>
                Department <span className="text-red-500">*</span>
              </label>
              <select
                id="department"
                name="department"
                value={form.department}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Select department</option>
                {allDepartments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <FieldError message={errors.department} />
            </div>

            {/* Job Title */}
            <div>
              <label htmlFor="job_title" className={labelClass}>
                Job Title <span className="text-red-500">*</span>
              </label>
              <input
                id="job_title"
                name="job_title"
                type="text"
                value={form.job_title}
                onChange={handleChange}
                className={inputClass}
              />
              <FieldError message={errors.job_title} />
            </div>

            {/* Hire Date */}
            <div>
              <label htmlFor="hire_date" className={labelClass}>
                Hire Date <span className="text-red-500">*</span>
              </label>
              <input
                id="hire_date"
                name="hire_date"
                type="date"
                value={form.hire_date}
                onChange={handleChange}
                className={inputClass}
              />
              <FieldError message={errors.hire_date} />
            </div>

            {/* Salary */}
            <div>
              <label htmlFor="salary" className={labelClass}>
                Salary <span className="text-red-500">*</span>
              </label>
              <input
                id="salary"
                name="salary"
                type="number"
                min="0"
                step="1"
                value={form.salary}
                onChange={handleChange}
                className={inputClass}
              />
              <FieldError message={errors.salary} />
            </div>

            {/* Status */}
            <div>
              <label htmlFor="status" className={labelClass}>
                Status
              </label>
              <select
                id="status"
                name="status"
                value={form.status}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Footer actions — inside form so Enter submits */}
          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-400 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
