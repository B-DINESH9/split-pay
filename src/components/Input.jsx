import React from 'react';

export default function Input({
  label,
  error,
  type = 'text',
  placeholder = '',
  value,
  onChange,
  required = false,
  className = '',
  id,
  ...props
}) {
  const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className={`flex flex-col gap-1.5 w-full ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold text-gray-300 tracking-wide uppercase px-0.5">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <input
        type={type}
        id={inputId}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className={`glass-input w-full px-4 py-3 rounded-xl text-sm transition-all focus:outline-none ${
          error ? 'border-red-500/50 focus:border-red-500/70 focus:ring-1 focus:ring-red-500/30' : ''
        }`}
        {...props}
      />
      {error && (
        <span className="text-xs text-red-400 font-medium px-0.5 mt-0.5">
          {error}
        </span>
      )}
    </div>
  );
}
