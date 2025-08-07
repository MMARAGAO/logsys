import { useState, useRef } from "react";
import { Button, Card, CardBody, Image } from "@heroui/react";
import { XMarkIcon, PhotoIcon, PlusIcon } from "@heroicons/react/24/outline";
import { supabase } from "@/lib/supabase";

type Props = {
  images: string[];
  onImagesChange: (images: string[]) => void;
  maxImages?: number;
};

export default function ImageUpload({
  images,
  onImagesChange,
  maxImages = 5,
}: Props) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadImage = async (file: File): Promise<string> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("estoque")
      .upload(filePath, file);

    if (uploadError) {
      throw new Error("Erro ao fazer upload da imagem: " + uploadError.message);
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("estoque").getPublicUrl(filePath);

    return publicUrl;
  };

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > maxImages) {
      alert(`Máximo de ${maxImages} imagens permitidas`);
      return;
    }

    setUploading(true);
    try {
      const uploadPromises = Array.from(files).map((file) => uploadImage(file));
      const uploadedUrls = await Promise.all(uploadPromises);

      onImagesChange([...images, ...uploadedUrls]);
    } catch (error) {
      console.error("Erro ao fazer upload:", error);
      alert("Erro ao fazer upload das imagens");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const removeImage = async (indexToRemove: number) => {
    const imageUrl = images[indexToRemove];

    // Extrair o nome do arquivo da URL para deletar do storage
    try {
      const urlParts = imageUrl.split("/");
      const fileName = urlParts[urlParts.length - 1];

      await supabase.storage.from("estoque").remove([fileName]);
    } catch (error) {
      console.error("Erro ao deletar imagem do storage:", error);
    }

    const newImages = images.filter((_, index) => index !== indexToRemove);
    onImagesChange(newImages);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">
          Fotos do Produto ({images.length}/{maxImages})
        </label>
        {images.length < maxImages && (
          <Button
            size="sm"
            variant="flat"
            color="primary"
            onPress={() => fileInputRef.current?.click()}
            isLoading={uploading}
            startContent={<PlusIcon className="w-4 h-4" />}
          >
            Adicionar Fotos
          </Button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />

      {images.length === 0 ? (
        <Card>
          <CardBody className="flex flex-col items-center justify-center p-8 text-center">
            <PhotoIcon className="w-12 h-12 text-default-400 mb-2" />
            <p className="text-default-500 text-sm">Nenhuma foto adicionada</p>
            <Button
              size="sm"
              variant="flat"
              color="primary"
              onPress={() => fileInputRef.current?.click()}
              isLoading={uploading}
              className="mt-2"
            >
              Selecionar Fotos
            </Button>
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {images.map((imageUrl, index) => (
            <Card key={index} className="relative">
              <CardBody className="p-2">
                <div className="relative">
                  <Image
                    src={imageUrl}
                    alt={`Foto ${index + 1}`}
                    width="100%"
                    className="object-contain rounded-lg h-56"
                  />
                  <Button
                    isIconOnly
                    color="danger"
                    variant="solid"
                    className="absolute top-0 right-0 z-10 rounded-full"
                    onPress={() => removeImage(index)}
                    startContent={<XMarkIcon className="w-6 h-6" />}
                  />
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
