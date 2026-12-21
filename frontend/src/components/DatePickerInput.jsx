import React from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Calendar } from 'lucide-react';

export default function DatePickerInput({
  selected,
  onChange,
  placeholder = 'Pilih tanggal',
  isClearable = true,
  minDate,
  maxDate,
  className = '',
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Calendar className="w-4 h-4 text-slate-400 absolute left-3 z-10 pointer-events-none" />
      <DatePicker
        selected={selected}
        onChange={onChange}
        dateFormat="dd MMM yyyy"
        placeholderText={placeholder}
        isClearable={isClearable}
        minDate={minDate}
        maxDate={maxDate}
        className="w-full pl-9 pr-8 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition"
      />
    </div>
  );
}
