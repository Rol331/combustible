"use client";

import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Search, ChevronDown, X } from "lucide-react";

export interface SearchItem {
  id: string;
  nombre: string;
  vigente?: boolean;
}

interface SearchInputProps {
  placeholder?: string;
  minChars?: number;
  onSearch: (query: string) => Promise<SearchItem[]>;
  onSelect: (item: SearchItem) => void;
  renderItem?: (item: SearchItem) => React.ReactNode;
  className?: string;
}

export const SearchInput = React.memo(function SearchInput({
  placeholder = "Buscar...",
  minChars = 3,
  onSearch,
  onSelect,
  renderItem,
  className = "",
}: SearchInputProps) {
  const [items, setItems] = useState<SearchItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const resetState = useCallback(() => {
    setItems([]);
    setIsSearching(false);
    setSearchQuery("");
    setSelectedIndex(-1);
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
      searchTimeout.current = null;
    }
  }, []);

  const scrollToSelectedItem = useCallback((index: number) => {
    const selectedElement = document.querySelector(`[data-index="${index}"]`);
    if (selectedElement) {
      selectedElement.scrollIntoView({ block: 'nearest' });
    }
  }, []);

  const handleSelect = useCallback((item: SearchItem) => {
    onSelect(item);
    resetState();
  }, [onSelect, resetState]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        resetState();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [resetState]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) return;

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          setSelectedIndex(prev => Math.min(prev + 1, items.length - 1));
          break;
        case 'ArrowUp':
          event.preventDefault();
          setSelectedIndex(prev => Math.max(prev - 1, -1));
          break;
        case 'Enter':
          event.preventDefault();
          if (selectedIndex >= 0 && items[selectedIndex]) {
            handleSelect(items[selectedIndex]);
          }
          break;
        case 'Escape':
          event.preventDefault();
          resetState();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [items, selectedIndex, handleSelect, resetState]);

  useEffect(() => {
    if (selectedIndex >= 0 && selectedIndex < items.length) {
      const itemElement = document.querySelector(`[data-index="${selectedIndex}"]`) as HTMLElement;
      if (itemElement) {
        itemElement.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex, items, searchRef, scrollToSelectedItem]);

  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);
    if (query.length < minChars) {
      setItems([]);
      return;
    }

    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    searchTimeout.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const resultados = await onSearch(query);
        setItems(resultados);
        setSelectedIndex(-1);
      } catch (error) {
        console.error('Error al buscar:', error);
      } finally {
        setIsSearching(false);
      }
    }, 500);
  }, [minChars, onSearch]);

  const defaultRenderItem = useMemo(() => (item: SearchItem) => (
    <div className="flex items-center justify-between">
      <div className="text-[11px] text-[var(--text-primary)] truncate">
        {item.nombre}
      </div>
      {item.vigente !== undefined && (
        <div className={`text-[11px] w-3 h-3 rounded-full ${
          item.vigente ? 'bg-lime-400' : 'bg-rose-400'
        }`} />
      )}
    </div>
  ), []);

  const renderItemFunction = useMemo(() => renderItem || defaultRenderItem, [renderItem, defaultRenderItem]);

  return (
    <div ref={searchRef} className={`relative ${className}`}>
      <div className="relative">
        <input
          type="text"
          placeholder={placeholder}
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full px-3 py-2 pr-10 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-3">
          {isSearching ? (
            <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
          ) : (
            <Search className="w-4 h-4 text-gray-400" />
          )}
        </div>
      </div>

      {items.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-y-auto">
          {items.map((item, index) => (
            <div
              key={item.id}
              data-index={index}
              className={`px-3 py-2 cursor-pointer hover:bg-gray-100 ${
                index === selectedIndex ? 'bg-blue-50' : ''
              }`}
              onClick={() => handleSelect(item)}
            >
              {renderItemFunction(item)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}); 