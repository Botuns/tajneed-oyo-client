import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ICreateOfficeDto } from "@/app/types/office";
import { officeService } from "@/app/services/office";
import { toast } from "@/hooks/use-toast";
import { errorMessage } from "@/lib/form-errors";

export function useCreateOffice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ICreateOfficeDto) => officeService.create(data),
    onSuccess: (_office, data) => {
      queryClient.invalidateQueries({ queryKey: ["offices"] });
      toast({ title: "Office created", description: `${data.name} was added.` });
    },
    onError: (error: Error) => {
      toast({
        title: "Couldn't create office",
        description: errorMessage(error),
        variant: "destructive",
      });
    },
  });
}
