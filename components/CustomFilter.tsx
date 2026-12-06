"use client";
import { Fragment } from "react";
import { useSearchParams } from "next/navigation";
import { Listbox, Transition } from "@headlessui/react";
import { CustomFilterProps } from "@/types";
import { updateSearchParams } from "@/utils";
import { useCatalog } from "./CatalogProvider";

const ICONS: Record<string, JSX.Element> = {
  fuel: (
    <path d="M4 20V6a2 2 0 012-2h6a2 2 0 012 2v14M3 20h12M14 10h2a2 2 0 012 2v4a1.5 1.5 0 003 0V9l-3-3M7 8h4" strokeLinecap="round" strokeLinejoin="round" />
  ),
  year: (
    <path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z" strokeLinecap="round" strokeLinejoin="round" />
  ),
};

const LABELS: Record<string, string> = { fuel: "Combustible", year: "Año" };
const OPTION_LABELS: Record<string, string> = { Fuel: "Todos", Year: "Todos", Gas: "Gasolina", Electricity: "Eléctrico" };

const CustomFilter = ({ title, options }: CustomFilterProps) => {
  const { navigate } = useCatalog();
  const searchParams = useSearchParams();

  // El valor seleccionado sale de la URL: sobrevive a recargas y enlaces compartidos
  const current = searchParams.get(title) ?? "";
  const selected = options.find((o) => o.value.toLowerCase() === current.toLowerCase()) ?? options[0];
  const label = (title: string) => OPTION_LABELS[title] ?? title;

  const handleChange = (option: { title: string; value: string }) => {
    navigate(updateSearchParams(title, option.value.toLowerCase()));
  };

  return (
    <Listbox value={selected} onChange={handleChange}>
      {({ open }) => (
        <div className="relative">
          <Listbox.Button className={`custom-filter__btn ${open ? "ring-2 ring-primary-blue/40 border-primary-blue" : ""} ${selected.value ? "bg-primary-blue/5 border-primary-blue/40" : ""}`}>
            <svg className="w-4 h-4 text-primary-blue shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {ICONS[title]}
            </svg>
            <span className="flex flex-col items-start leading-tight min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-grey font-semibold">{LABELS[title] ?? title}</span>
              <span className="block truncate font-semibold text-black-100">{label(selected.title)}</span>
            </span>
            <svg className={`w-4 h-4 ml-auto text-grey transition-transform duration-300 ${open ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Listbox.Button>

          <Transition
            as={Fragment}
            enter="transition ease-out duration-150"
            enterFrom="opacity-0 -translate-y-1 scale-95"
            enterTo="opacity-100 translate-y-0 scale-100"
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0 scale-95"
          >
            <Listbox.Options className="custom-filter__options">
              {options.map((option) => (
                <Listbox.Option
                  key={option.title}
                  value={option}
                  className={({ active }) =>
                    `relative cursor-pointer select-none mx-1 rounded-lg py-2 pl-9 pr-3 transition-colors ${active ? "bg-primary-blue text-white" : "text-black-100"}`
                  }
                >
                  {({ selected: isSelected }) => (
                    <>
                      {isSelected && (
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                      <span className={`block truncate ${isSelected ? "font-bold" : "font-medium"}`}>{label(option.title)}</span>
                    </>
                  )}
                </Listbox.Option>
              ))}
            </Listbox.Options>
          </Transition>
        </div>
      )}
    </Listbox>
  );
};

export default CustomFilter;
