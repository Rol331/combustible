"use client";

import { useState, useEffect } from "react";
import {
  CloudArrowDownIcon,
  Bars3BottomRightIcon,
  UserGroupIcon,
  UsersIcon,
  ArrowLongRightIcon,
  CreditCardIcon,
} from "@heroicons/react/24/outline";
import Button from "@/components/ui/button";
import { LineChart, Line } from "recharts";

const data = [
  { value: 4 },
  { value: 9 },
  { value: 2 },
  { value: 4 },
  { value: 1 },
  { value: 7 },
  { value: 2 },
  { value: 9 },
];

const ChartComponent = () => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <div className="w-[100px] h-[50px]" />;
  }

  return (
    <LineChart width={100} height={50} data={data}>
      <Line
        type="monotone"
        dataKey="value"
        stroke="#8884d8"
        strokeWidth={2}
        dot={false}
      />
    </LineChart>
  );
};

export default function Page() {
  return (
    <div className="dashboard-container">
      
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-[var(--text-primary)] text-[18px] font-bold">
            Bienvenido de nuevo !
          </h1>
          <span className="text-[var(--text-primary)]/70 text-[14px]">
            Realice un seguimiento de su actividad reciente aquí.
          </span>
        </div>
        <div className="flex gap-2 hidden md:flex md:block">
          <Button variant="danger">
            <Bars3BottomRightIcon className="w-4 me-1" strokeWidth={3} />
            Filtros
          </Button>
          <Button variant="success" outline>
            <CloudArrowDownIcon className="w-4 me-1" strokeWidth={3} />
            Exportar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">

        <div className="rounded-md p-5 bg-red-600/70 bg-[url('/assets/images/media/media65.png')] bg-cover bg-center bg-blend-overlay border border-[var(--border-color)]">
          <h1 className="text-white text-lg font-bold">
            Tu objetivo está incompleto
          </h1>
          <p className="text-white text-[13px] mb-2">
            Has completado el 48% del objetivo dado, también puedes consultar tu
            estado.
          </p>
          <div className="flex justify-end">
            <a className="text-white underline font-semibold text-[13px]">
              Click aquí
            </a>
          </div>
        </div>

        <div className="bg-[var(--card-bg)] border border-[var(--border-color)] rounded-md p-5 flex gap-4">
          <div className="w-[14.28%] flex items-start">
            <div className="bg-red-500 rounded-full p-2">
              <UserGroupIcon className="w-6 text-[var(--text-primary)]" />
            </div>
          </div>
          <div className="w-full space-y-2">
            <div className="flex justify-between gap-2">
              <div className="flex-grow text-[var(--text-primary)]">
                <p className="text-sm text-[var(--text-primary)]">Total Customers</p>
                <p className="text-2xl font-bold">1,02,890</p>
              </div>
              <div className="flex-grow flex items-center justify-center">
                <ChartComponent />
              </div>
            </div>
            <div className="flex justify-between items-center text-sm">
              <p className="flex items-center gap-1 text-red-500 px-3 py-1 rounded-md cursor-pointer hover:bg-white/10 transition">
                Ver todo
                <ArrowLongRightIcon className="w-4" />
              </p>
              <div className="text-right">
                <p className="text-green-500 font-semibold">+ 40%</p>
                <p className="text-[var(--text-primary)] text-xs">Este mes</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[var(--card-bg)] border border-[var(--border-color)] rounded-md p-5 flex gap-4">
          <div className="w-[14.28%] flex items-start">
            <div className="bg-cyan-500 rounded-full p-2">
              <UsersIcon className="w-6 text-white" />
            </div>
          </div>
          <div className="w-full space-y-2">
            <div className="flex justify-between gap-2">
              <div className="flex-grow text-[var(--text-primary)]">
                <p className="text-sm text-[var(--text-primary)]">Total Clientes</p>
                <p className="text-2xl font-bold">51,562</p>
              </div>
              <div className="flex-grow flex items-center justify-center">
                <ChartComponent />
              </div>
            </div>
            <div className="flex justify-between items-center text-sm">
              <p className="flex items-center gap-1 text-red-500 px-3 py-1 rounded-md cursor-pointer hover:bg-white/10 transition">
                Ver todo
                <ArrowLongRightIcon className="w-4" />
              </p>
              <div className="text-right">
                <p className="text-green-500 font-semibold">+ 25%</p>
                <p className="text-[var(--text-primary)] text-xs">Este mes</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[var(--card-bg)] border border-[var(--border-color)] rounded-md p-5 flex gap-4">
          <div className="w-[14.28%] flex items-start">
            <div className="bg-blue-500 rounded-full p-2">
              <CreditCardIcon className="w-6 text-[var(--text-primary)]" />
            </div>
          </div>
          <div className="w-full space-y-2">
            <div className="flex justify-between gap-2">
              <div className="flex-grow text-[var(--text-primary)]">
                <p className="text-sm text-[var(--text-primary)]">Total Facturas</p>
                <p className="text-2xl font-bold">2,358</p>
              </div>
              <div className="flex-grow flex items-center justify-center">
                <ChartComponent />
              </div>
            </div>
            <div className="flex justify-between items-center text-sm">
              <p className="flex items-center gap-1 text-red-500 px-3 py-1 rounded-md cursor-pointer hover:bg-white/10 transition">
                Ver todo
                <ArrowLongRightIcon className="w-4" />
              </p>
              <div className="text-right">
                <p className="text-green-500 font-semibold">+ 28.5%</p>
                <p className="text-[var(--text-primary)] text-xs">Este mes</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
