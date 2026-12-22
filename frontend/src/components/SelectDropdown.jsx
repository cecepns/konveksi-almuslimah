import React from 'react';
import Select from 'react-select';
import CreatableSelect from 'react-select/creatable';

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
  creatable = false,
  onCreateOption,
  className = '',
}) {
  const Component = creatable ? CreatableSelect : Select;

  const selectedOption =
    typeof value === 'string' || typeof value === 'number'
      ? options.find((opt) => opt.value === value) || (value ? { value, label: String(value) } : null)
      : value;

  return (
    <Component
      className={className}
      options={options}
      value={selectedOption}
      onChange={onChange}
      placeholder={placeholder}
      isClearable={isClearable}
      isSearchable={isSearchable}
      isDisabled={isDisabled}
      styles={customStyles}
      menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
      {...(creatable
        ? {
            createOptionPosition: 'first',
            onCreateOption,
            formatCreateLabel: (inputValue) => `+ Tambah bahan "${inputValue}"`,
          }
        : {})}
      noOptionsMessage={() => 'Data tidak ditemukan'}
    />
  );
}
