import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Divider,
  Avatar,
  Button,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  DropdownSection,
  Chip,
} from "@heroui/react";
import {
  PencilSquareIcon,
  TrashIcon,
  EllipsisVerticalIcon,
  UserIcon,
  CalendarIcon,
  WrenchScrewdriverIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { useAuthStore } from "@/store/authZustand";
import { getClientes } from "@/lib/clientes";
import { useEffect, useState } from "react";
import jsPDF from "jspdf";
import { FaTools } from "react-icons/fa";

type Props = {
  ordem: any;
  onEdit: (ordem: any) => void;
  onDelete: (ordem: any) => void;
};

export default function OrdemCard({ ordem, onEdit, onDelete }: Props) {
  const authUser = useAuthStore((state) => state.user);
  const fotos: string[] = ordem.fotos || [];
  const [fotoIndex, setFotoIndex] = useState(0);
  const [cliente, setCliente] = useState<any>(null);

  const handlePrev = () =>
    setFotoIndex((prev) => (prev === 0 ? fotos.length - 1 : prev - 1));
  const handleNext = () =>
    setFotoIndex((prev) => (prev === fotos.length - 1 ? 0 : prev + 1));

  const handleDownloadPDF = () => {
    const doc = new jsPDF();

    // Cores e configurações
    const primaryColor = [41, 128, 185]; // Azul profissional
    const secondaryColor = [52, 73, 94]; // Cinza escuro
    const lightGray = [236, 240, 241]; // Cinza claro
    const textColor = [44, 62, 80]; // Texto principal

    let yPosition = 20;

    // === CABEÇALHO ===
    // Fundo do cabeçalho
    doc.setFillColor(...(primaryColor as [number, number, number]));
    doc.rect(0, 0, 210, 35, "F");

    // Título principal
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("ORDEM DE SERVIÇO", 105, 18, { align: "center" });

    // Número da OS
    doc.setFontSize(14);
    doc.setFont("helvetica", "normal");
    doc.text(`OS #${ordem.id || "Nova"}`, 105, 28, { align: "center" });

    yPosition = 50;

    // === FUNÇÃO PARA CRIAR SEÇÕES ===
    const createSection = (title, fields, startY) => {
      let currentY = startY;

      // Título da seção
      doc.setFillColor(...(lightGray as [number, number, number]));
      doc.rect(10, currentY - 5, 190, 12, "F");

      doc.setTextColor(...(secondaryColor as [number, number, number]));
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(title, 15, currentY + 2);

      currentY += 15;

      // Campos da seção
      doc.setTextColor(...(textColor as [number, number, number]));
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      const leftColumn = [];
      const rightColumn = [];

      // Dividir campos em duas colunas
      fields.forEach((field, index) => {
        if (index % 2 === 0) {
          leftColumn.push(field);
        } else {
          rightColumn.push(field);
        }
      });

      // Renderizar colunas
      const maxRows = Math.max(leftColumn.length, rightColumn.length);

      for (let i = 0; i < maxRows; i++) {
        if (leftColumn[i]) {
          doc.setFont("helvetica", "bold");
          doc.text(`${leftColumn[i].label}:`, 15, currentY);
          doc.setFont("helvetica", "normal");

          // Quebrar texto longo
          const value = leftColumn[i].value || "-";
          const splitText = doc.splitTextToSize(value.toString(), 75);
          doc.text(splitText, 15, currentY + 5);

          const textHeight = splitText.length * 5;
          if (textHeight > 5) currentY += textHeight - 5;
        }

        if (rightColumn[i]) {
          doc.setFont("helvetica", "bold");
          doc.text(`${rightColumn[i].label}:`, 110, currentY);
          doc.setFont("helvetica", "normal");

          // Quebrar texto longo
          const value = rightColumn[i].value || "-";
          const splitText = doc.splitTextToSize(value.toString(), 75);
          doc.text(splitText, 110, currentY + 5);

          const textHeight = splitText.length * 5;
          if (textHeight > 5) currentY += textHeight - 5;
        }

        currentY += 15;
      }

      return currentY + 5;
    };

    // === SEÇÃO DADOS DO CLIENTE ===
    if (cliente) {
      const clienteFields = [
        { label: "Nome", value: cliente.nome },
        { label: "Tipo", value: cliente.tipo },
        { label: "Email", value: cliente.email },
        { label: "Documento", value: cliente.doc },
        { label: "Telefone", value: cliente.telefone },
        { label: "Instagram", value: cliente.instagram },
        { label: "WhatsApp", value: cliente.whatsapp ? "Sim" : "Não" },
        { label: "Endereço", value: cliente.endereco },
      ];

      yPosition = createSection("DADOS DO CLIENTE", clienteFields, yPosition);
    }

    // === SEÇÃO EQUIPAMENTO ===
    const equipamentoFields = [
      { label: "Modelo", value: ordem.modelo },
      { label: "Cor", value: ordem.cor },
      { label: "Defeito Relatado", value: ordem.defeito },
      { label: "Diagnóstico", value: ordem.diagnostico },
    ];

    yPosition = createSection(
      "DADOS DO EQUIPAMENTO",
      equipamentoFields,
      yPosition
    );

    // === SEÇÃO SERVIÇO ===
    const servicoFields = [
      { label: "Técnico Responsável", value: ordem.tecnico_responsavel },
      {
        label: "Valor do Serviço",
        value: ordem.valor ? `R$ ${parseFloat(ordem.valor).toFixed(2)}` : "-",
      },
      {
        label: "Data de Entrada",
        value: ordem.entrada
          ? new Date(ordem.entrada).toLocaleDateString("pt-BR")
          : "-",
      },
      { label: "Status", value: ordem.status },
      { label: "Prioridade", value: ordem.prioridade },
    ];

    yPosition = createSection("DADOS DO SERVIÇO", servicoFields, yPosition);

    // === SEÇÃO OBSERVAÇÕES ===
    if (ordem.observacoes && ordem.observacoes.trim()) {
      doc.setFillColor(...(lightGray as [number, number, number]));
      doc.rect(10, yPosition - 5, 190, 12, "F");

      doc.setTextColor(...(secondaryColor as [number, number, number]));
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("OBSERVAÇÕES", 15, yPosition + 2);

      yPosition += 15;

      doc.setTextColor(...(textColor as [number, number, number]));
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      const obsText = doc.splitTextToSize(ordem.observacoes, 180);
      doc.text(obsText, 15, yPosition);
      yPosition += obsText.length * 5 + 10;
    }

    // === RODAPÉ ===
    const pageHeight = doc.internal.pageSize.height;

    // Linha separadora
    doc.setDrawColor(...(primaryColor as [number, number, number]));
    doc.setLineWidth(0.5);
    doc.line(10, pageHeight - 30, 200, pageHeight - 30);

    // Informações do rodapé
    doc.setTextColor(...(secondaryColor as [number, number, number]));
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text(
      "Documento gerado automaticamente pelo sistema",
      105,
      pageHeight - 20,
      { align: "center" }
    );
    doc.text(
      `Data de emissão: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}`,
      105,
      pageHeight - 15,
      { align: "center" }
    );

    // Assinatura
    doc.setDrawColor(...(textColor as [number, number, number]));
    doc.setLineWidth(0.3);
    doc.line(15, pageHeight - 5, 85, pageHeight - 5);
    doc.line(125, pageHeight - 5, 195, pageHeight - 5);

    doc.setFontSize(7);
    doc.text("Assinatura do Cliente", 50, pageHeight - 2, { align: "center" });
    doc.text("Assinatura do Técnico", 160, pageHeight - 2, { align: "center" });

    // Salvar o PDF
    const nomeArquivo = `OS-${(ordem.id || "nova").toString().padStart(4, "0")}-${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(nomeArquivo);
  };

  useEffect(() => {
    async function fetchCliente() {
      const clientes = await getClientes(authUser?.uuid);
      const encontrado = clientes.find((c: any) => c.id === ordem.id_cliente);
      setCliente(encontrado);
    }
    fetchCliente();
  }, [ordem.id_cliente, authUser?.uuid]);

  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchMoveX, setTouchMoveX] = useState<number | null>(null);
  const [mouseStartX, setMouseStartX] = useState<number | null>(null);
  const [mouseMoveX, setMouseMoveX] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  // Passagem automática
  useEffect(() => {
    if (isPaused || fotos.length <= 1) return;
    const timer = setInterval(() => {
      setFotoIndex((prev) => (prev === fotos.length - 1 ? 0 : prev + 1));
    }, 5500); // 3,5 segundos
    return () => clearInterval(timer);
  }, [isPaused, fotos.length]);

  return (
    <Card>
      <CardHeader className="flex flex-col  items-start justify-between gap-4">
        <div
          className="relative w-full h-54"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div
            className="w-full h-full flex items-center justify-center bg-gray-100 rounded-md shadow-sm border-2 border-default overflow-hidden"
            onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
            onTouchMove={(e) => setTouchMoveX(e.touches[0].clientX)}
            onTouchEnd={() => {
              if (touchStartX !== null && touchMoveX !== null) {
                const diff = touchStartX - touchMoveX;
                if (diff > 50) handleNext();
                if (diff < -50) handlePrev();
              }
              setTouchStartX(null);
              setTouchMoveX(null);
            }}
            onMouseDown={(e) => setMouseStartX(e.clientX)}
            onMouseMove={(e) => {
              if (mouseStartX !== null) setMouseMoveX(e.clientX);
            }}
            onMouseUp={() => {
              if (mouseStartX !== null && mouseMoveX !== null) {
                const diff = mouseStartX - mouseMoveX;
                if (diff > 50) handleNext();
                if (diff < -50) handlePrev();
              }
              setMouseStartX(null);
              setMouseMoveX(null);
            }}
            onMouseLeave={() => {
              setMouseStartX(null);
              setMouseMoveX(null);
            }}
          >
            {fotos.length > 0 ? (
              <img
                src={fotos[fotoIndex]}
                alt={`Foto ${fotoIndex + 1}`}
                className="object-contain w-full h-full"
              />
            ) : (
              <Avatar name={ordem.modelo} size="lg" />
            )}
          </div>
          {fotos.length > 1 && (
            <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-2">
              {fotos.map((_, idx) => (
                <span
                  key={idx}
                  className={`w-2 h-2 rounded-full cursor-pointer transition-all duration-200 ${idx === fotoIndex ? "bg-primary scale-125" : "bg-gray-300"}`}
                  onClick={() => setFotoIndex(idx)}
                />
              ))}
            </div>
          )}
        </div>
        <div className="flex items-start justify-between w-full">
          <div className="flex gap-4">
            <div>
              <p className="font-semibold text-lg">{ordem.modelo}</p>
              <div className="flex items-center gap-2 text-default-600">
                {ordem.status && (
                  <span className="text-xs flex items-center gap-1">
                    <WrenchScrewdriverIcon className="w-4 h-4" /> {ordem.status}
                  </span>
                )}
                {ordem.prioridade && (
                  <Chip color="warning" variant="dot" className="text-xs">
                    {ordem.prioridade}
                  </Chip>
                )}
              </div>
            </div>
          </div>
          {(authUser?.permissoes?.editar_usuarios ||
            authUser?.permissoes?.excluir_usuarios) && (
            <Dropdown>
              <DropdownTrigger>
                <Button
                  isIconOnly
                  size="sm"
                  variant="faded"
                  startContent={<EllipsisVerticalIcon className="w-5 h-5" />}
                />
              </DropdownTrigger>
              <DropdownMenu>
                <DropdownSection title="Ações">
                  {authUser?.permissoes?.editar_usuarios && (
                    <DropdownItem
                      key={`edit-${ordem.id}`}
                      onPress={() => onEdit(ordem)}
                      startContent={
                        <PencilSquareIcon className="w-5 h-5 text-primary" />
                      }
                    >
                      Editar
                    </DropdownItem>
                  )}
                  {authUser?.permissoes?.excluir_usuarios && (
                    <DropdownItem
                      key={`delete-${ordem.id}`}
                      onPress={() => onDelete(ordem)}
                      startContent={
                        <TrashIcon className="w-5 h-5 text-danger" />
                      }
                    >
                      Deletar
                    </DropdownItem>
                  )}
                  <DropdownItem
                    key={`view-${ordem.id}`}
                    onPress={handleDownloadPDF}
                    startContent={
                      <WrenchScrewdriverIcon className="w-5 h-5 text-success" />
                    }
                  >
                    Baixar PDF
                  </DropdownItem>
                </DropdownSection>
              </DropdownMenu>
            </Dropdown>
          )}
        </div>
        {cliente && cliente.nome && (
          <div className="flex items-center gap-2">
            <UserIcon className="w-5 h-5 " />
            <span className="text-sm">{cliente.nome}</span>
          </div>
        )}
      </CardHeader>
      <Divider />
      <CardBody>
        <div className="flex flex-col gap-1 text-default-600 text-sm">
          {ordem.defeito && (
            <div>
              <span className="font-medium">Defeito:</span> {ordem.defeito}
            </div>
          )}
          {ordem.diagnostico && (
            <div>
              <span className="font-medium">Diagnóstico:</span>{" "}
              {ordem.diagnostico}
            </div>
          )}

          {ordem.valor && (
            <div>
              <span className="font-medium">Valor:</span> R$ {ordem.valor}
            </div>
          )}
          {ordem.entrada && (
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" />
              <span>Entrada: {ordem.entrada}</span>
            </div>
          )}
          {ordem.tecnico_responsavel && (
            <div className="flex items-center gap-2">
              <FaTools className="w-4 h-4" />
              <span>{ordem.tecnico_responsavel}</span>
            </div>
          )}
        </div>
      </CardBody>
      <Divider />
      <CardFooter className="flex justify-between items-center">
        <span className="text-xs text-default-500">
          Criada em:{" "}
          {ordem.createdat
            ? new Date(ordem.createdat).toLocaleDateString()
            : "--"}
        </span>
        <Chip
          color={ordem.status === "Finalizada" ? "success" : "primary"}
          variant="flat"
        >
          {ordem.status}
        </Chip>
      </CardFooter>
    </Card>
  );
}
