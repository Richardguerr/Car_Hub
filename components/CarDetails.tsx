"use client";
import { CarProps } from '@/types';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { Fragment } from 'react';
import { Dialog, Tab, Transition } from '@headlessui/react'
import CarGallery from './CarGallery';

// three.js solo funciona en el navegador: se carga bajo demanda y sin SSR
const Car3DViewer = dynamic(() => import('./Car3DViewer'), {
    ssr: false,
    loading: () => (
        <div className='w-full aspect-[16/10] rounded-xl bg-primary-blue-100 flex-center animate-pulse text-grey text-sm'>
            Cargando visor 3D…
        </div>
    ),
});

interface CarDetailsProps {
    isOpen:boolean;
    closeModal: () => void;
    car: CarProps;
    /** Pestaña inicial: 0 fotos, 1 vista 3D, 2 especificaciones */
    initialTab?: number;
}

const TABS = ['Fotos reales', 'Vista 3D', 'Especificaciones'];

const CarDetails = ({isOpen,closeModal,car,initialTab = 0}:CarDetailsProps) => {
  return (
    <>
        <Transition appear show={isOpen} as={Fragment} >
            <Dialog as="div" className="relative z-[100]" onClose={closeModal}>
                <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom='opacity-0'
                enterTo='opacity-100'
                leave='ease-in duration-200'
                leaveFrom='opacity-100'
                leaveTo='opacity-0'
                >
                    <div className='fixed inset-0 bg-black-100/50 backdrop-blur-sm' />
                </Transition.Child>

                <div className='fixed inset-0 overflow-y-auto'>
                    <div className='flex min-h-full items-center justify-center p-4 text-center'>
                    <Transition.Child
                        as={Fragment}
                        enter="ease-out duration-300"
                        enterFrom='opacity-0 scale-95'
                        enterTo='opacity-100 scale-100'
                        leave='ease-in duration-200'
                        leaveFrom='opacity-100 scale-100'
                        leaveTo='opacity-0 scale-95'
                    >
                        <Dialog.Panel className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto transform rounded-2xl bg-white p-6 text-left shadow-xl transition-all flex flex-col gap-5">
                            <button
                            type='button'
                            className='absolute top-2 right-2 z-10 w-fit p-2 bg-primary-blue-100 rounded-full'
                            onClick={closeModal}
                            aria-label='Cerrar'
                            >
                                <Image src="/close.svg" alt='close' width={20} height={20} className='object-contain' />
                            </button>

                            <Dialog.Title className='font-extrabold text-2xl capitalize pr-10'>
                                {car.make} {car.model} <span className='text-grey font-semibold text-lg'>{car.year}</span>
                            </Dialog.Title>

                            <Tab.Group defaultIndex={initialTab}>
                                <Tab.List className='flex gap-1 rounded-full bg-primary-blue-100 p-1 overflow-x-auto'>
                                    {TABS.map((tab) => (
                                        <Tab
                                            key={tab}
                                            className={({ selected }) =>
                                                `flex-1 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold outline-none transition ${
                                                    selected ? 'bg-primary-blue text-white shadow' : 'text-black-100 hover:bg-white'
                                                }`
                                            }
                                        >
                                            {tab}
                                        </Tab>
                                    ))}
                                </Tab.List>

                                {/* unmount (por defecto) evita mantener vivo el WebGL cuando no se ve */}
                                <Tab.Panels>
                                    <Tab.Panel>
                                        <CarGallery car={car} />
                                    </Tab.Panel>

                                    <Tab.Panel>
                                        <Car3DViewer car={car} />
                                    </Tab.Panel>

                                    <Tab.Panel>
                                        <div className='flex flex-col gap-2'>
                                            {Object.entries(car).filter(([key]) => key !== 'image').map(([key,value]) => (
                                                <div className='flex justify-between gap-5 w-full text-right border-b border-black/5 py-1.5' key={key}>
                                                    <h4 className='text-grey capitalize'>{key.split("_").join(" ")}</h4>
                                                    <p className='text-black-100 font-semibold'>{value}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </Tab.Panel>
                                </Tab.Panels>
                            </Tab.Group>
                        </Dialog.Panel>
                    </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition>
    </>
  )
}

export default CarDetails
