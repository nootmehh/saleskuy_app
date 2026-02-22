import { CustomButton } from "@/components/ui/customButton";

type DeleteConfirmationModalProps = {
	isOpen: boolean;
	onCancel: () => void;
	onConfirm: () => void;
};

export default function DeleteConfirmationModal({
	isOpen,
	onCancel,
	onConfirm,
}: DeleteConfirmationModalProps) {
	if (!isOpen) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
			<div className="w-full max-w-md rounded-2xl bg-white-1 p-6 shadow-lg">
				<div className="text-base font-semibold text-primary-blue text-center">
					Are you sure you want to delete this content?
				</div>
				<div className="mt-6 flex gap-4 items-center justify-between">
					<CustomButton variant="primary" size="md" onClick={onCancel}
                    className=" w-full">
						Cancel
					</CustomButton>
					<CustomButton variant="outline" size="md" onClick={onConfirm} className=" w-full">
						OK
					</CustomButton>
				</div>
			</div>
		</div>
	);
}
