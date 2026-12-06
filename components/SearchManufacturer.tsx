"use client";

import { useState, Fragment } from "react";
import { SearchManufacturerProps } from "@/types";
import { manufacturers } from "@/constants";
import { Combobox, Transition } from "@headlessui/react";

const SearchManufacturer = ({ manufacturer, setManufacturer }: SearchManufacturerProps) => {
  const [query, setQuery] = useState("");

  const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, "");
  const filteredManufacturers =
    query === "" ? manufacturers : manufacturers.filter((item) => normalize(item).includes(normalize(query)));

  return (
    <div className="search-manufacturer">
      <Combobox value={manufacturer as string} onChange={(value: string) => setManufacturer(value ?? "")}>
        <div className="relative w-full">
          <Combobox.Button className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-blue" aria-label="Ver marcas">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 13l1.5-4.5A2 2 0 018.4 7h7.2a2 2 0 011.9 1.5L19 13M5 13h14M5 13v4m14-4v4M7 17h.01M17 17h.01M4 17h16v1.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5V17z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Combobox.Button>
          <Combobox.Input
            className="search-manufacturer__input"
            placeholder="Marca (ej. Toyota)"
            displayValue={(value: string) => value}
            onChange={(e) => setQuery(e.target.value)}
          />

          <Transition
            as={Fragment}
            enter="transition ease-out duration-150"
            enterFrom="opacity-0 -translate-y-1"
            enterTo="opacity-100 translate-y-0"
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
            afterLeave={() => setQuery("")}
          >
            <Combobox.Options className="search-manufacturer__options">
              {filteredManufacturers.length === 0 ? (
                <div className="px-4 py-3 text-sm text-grey">No encontramos “{query}”</div>
              ) : (
                filteredManufacturers.map((item) => (
                  <Combobox.Option
                    key={item}
                    value={item}
                    className={({ active }) =>
                      `search-manufacturer__option ${active ? "bg-primary-blue text-white" : "text-black-100"}`
                    }
                  >
                    {({ selected }) => (
                      <>
                        {selected && (
                          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                        <span className={`block truncate ${selected ? "font-bold" : "font-medium"}`}>{item}</span>
                      </>
                    )}
                  </Combobox.Option>
                ))
              )}
            </Combobox.Options>
          </Transition>
        </div>
      </Combobox>
    </div>
  );
};

export default SearchManufacturer;
