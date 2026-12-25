import React from 'react';
import Select from 'react-select';
import CreatableSelect from 'react-select/creatable';
import AsyncSelect from 'react-select/async';
import AsyncCreatableSelect from 'react-select/async-creatable';

const customStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: '42px',
    borderRadius: '0.625rem',
    borderColor: state.isFocused ? '#059669' : '#cbd5e1',
    boxShadow: state.isFocused ? '0 0 0 2px rgba(5, 150, 105, 0.18)' : 'none',
    '&:hover': {
      borderColor: '#059669',
    },
    backgroundColor: state.isDisabled ? '#f1f5f9' : '#ffffff',
    fontSize: '0.875rem',
  }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isSelected
      ? '#059669'
      : state.isFocused
      ? '#ecfdf5'
      : '#ffffff',
    color: state.isSelected ? '#ffffff' : '#1e293b',
    fontSize: '0.875rem',
    cursor: 'pointer',
  }),
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  multiValue: (base) => ({
    ...base,
    backgroundColor: '#ecfdf5',
    borderRadius: '0.5rem',
    border: '1px solid #a7f3d0',
  }),
  multiValueLabel: (base) => ({
    ...base,
    color: '#065f46',
    fontWeight: 600,
    fontSize: '0.75rem',
  }),
  multiValueRemove: (base) => ({
    ...base,
    color: '#047857',
    '&:hover': {
      backgroundColor: '#d1fae5',
      color: '#064e3b',
    },
  }),
  placeholder: (base) => ({ ...base, color: '#94a3b8' }),
};

export default function SelectDropdown({
  options = [],
  value,
  onChange,
  placeholder = 'Pilih...',
  isClearable = false,
  isSearchable = true,
  isDisabled = false,
  isMulti = false,
  creatable = false,
  loadOptions,
  defaultOptions = true,
  onCreateOption,
  className = '',
}) {
  const isAsync = typeof loadOptions === 'function';
  const Component = isAsync
    ? creatable
      ? AsyncCreatableSelect
      : AsyncSelect
    : creatable
    ? CreatableSelect
    : Select;

  const selectedOption = isMulti
    ? (Array.isArray(value) ? value : []).map((v) =>
        typeof v === 'string' || typeof v === 'number'
          ? options.find((opt) => opt.value === v) || { value: v, label: String(v) }
          : v
      )
    : typeof value === 'string' || typeof value === 'number'
    ? options.find((opt) => opt.value === value) || (value ? { value, label: String(value) } : null)
    : value;

  return (
    <Component
      className={className}
      {...(isAsync ? { loadOptions, defaultOptions, cacheOptions: false, filterOption: null } : { options })}
      value={selectedOption}
      onChange={onChange}
      placeholder={placeholder}
      isClearable={isClearable}
      isSearchable={isSearchable}
      isDisabled={isDisabled}
      isMulti={isMulti}
      styles={customStyles}
      menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
      loadingMessage={() => 'Memuat data dari server...'}
      {...(creatable
        ? {
            createOptionPosition: 'first',
            onCreateOption,
            formatCreateLabel: (inputValue) => `+ Tambah "${inputValue}"`,
          }
        : {})}
      noOptionsMessage={() => 'Data tidak ditemukan'}
    />
  );
}
