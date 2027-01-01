"use client";

import { ProjecaoManager } from "@/components/projecao/ProjecaoManager";

interface ProjecaoDetalhePageProps {
  params: {
    projecaoId: string;
  };
}

export default function ProjecaoDetalhePage({ params }: ProjecaoDetalhePageProps) {
  return (
    <div className="flex flex-row">
      <ProjecaoManager projecaoId={params.projecaoId} />
    </div>
  );
}
