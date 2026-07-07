import { useState, type FormEvent, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  FileText,
  User,
  Smartphone,
  Archive,
  ShieldCheck,
  UploadCloud,
  X
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { wrapMotokoOptional } from '@/lib/motokoUtils';

const STEPS = [
  { id: 'details', title: 'Digital Evidence', icon: Smartphone },
  { id: 'upload', title: 'Upload & Submit', icon: UploadCloud },
];

const SubmitEvidence = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    caseNumber: '',
    description: '',
    evidenceType: 'Digital',
    tags: '',
    collectorName: '',
    collectorRole: '',
    collectionDateTime: '',
    collectionLocation: '',
    legalAuthority: '',
    deviceSerial: '',
    deviceIMEI: '',
    deviceMAC: '',
    deviceIP: '',
    deviceAccountId: '',
    storageLocation: '',
    packagingType: '',
    sealTags: '',
  });

  const [file, setFile] = useState<File | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    setFile(selected);
  };

  const nextStep = () => {
    if (currentStep === 0 && (!formData.caseNumber || !formData.description)) {
      toast.error("Case number and description are required");
      return;
    }
    setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
  };

  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 0));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error('Evidence file is required for final submission');
      return;
    }

    setIsSubmitting(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const evidenceActor = await getEvidenceActor();

      const parsedTags = formData.tags.split(',').map(t => t.trim()).filter(Boolean);
      const parsedSealTags = formData.sealTags.split(',').map(t => t.trim()).filter(Boolean);

      const toOptText = (v: string) => wrapMotokoOptional(v.trim() || null);
      const toOptTimestamp = (v: string) => {
        const d = Date.parse(v);
        return isNaN(d) ? wrapMotokoOptional<bigint>(null) : wrapMotokoOptional<bigint>(BigInt(d) * 1_000_000n);
      };

      const result = await evidenceActor.createEvidenceAdvanced(
        formData.caseNumber.trim(),
        formData.description.trim(),
        formData.evidenceType,
        parsedTags,
        Array.from(bytes),
        file.type || 'application/octet-stream',
        toOptText(formData.collectorName),
        toOptText(formData.collectorRole),
        toOptTimestamp(formData.collectionDateTime),
        toOptText(formData.collectionLocation),
        toOptText(formData.legalAuthority),
        toOptText(formData.deviceSerial),
        toOptText(formData.deviceIMEI),
        toOptText(formData.deviceMAC),
        toOptText(formData.deviceIP),
        toOptText(formData.deviceAccountId),
        toOptText(formData.storageLocation),
        toOptText(formData.packagingType),
        parsedSealTags
      ) as any;

      toast.success('Blockchain submission successful', {
        description: `Evidence ID: ${result.id}`,
      });

      // Reset
      setCurrentStep(0);
      setFile(null);
      setFormData({
        caseNumber: '',
        description: '',
        evidenceType: 'Digital',
        tags: '',
        collectorName: '',
        collectorRole: '',
        collectionDateTime: '',
        collectionLocation: '',
        legalAuthority: '',
        deviceSerial: '',
        deviceIMEI: '',
        deviceMAC: '',
        deviceIP: '',
        deviceAccountId: '',
        storageLocation: '',
        packagingType: '',
        sealTags: '',
      });

    } catch (err) {
      console.error(err);
      toast.error('Submission failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepContent = useMemo(() => {
    switch (currentStep) {
      case 0:
        return (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="caseNumber">Case Number</Label>
                <Input id="caseNumber" value={formData.caseNumber} onChange={handleInputChange} placeholder="CASE-2025-0001" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deviceMAC">Target MAC Address</Label>
                <Input id="deviceMAC" value={formData.deviceMAC} onChange={handleInputChange} placeholder="00:1B:44:11:3A:B7" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="deviceIP">Target Network IP</Label>
                <Input id="deviceIP" value={formData.deviceIP} onChange={handleInputChange} placeholder="192.168.1.100" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tags">Tags (Comma separated)</Label>
                <Input id="tags" value={formData.tags} onChange={handleInputChange} placeholder="forensics, drive-image" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Digital Evidence Description</Label>
              <Textarea id="description" value={formData.description} onChange={handleInputChange} placeholder="Describe the digital evidence payload..." rows={3} className="rounded-xl" required />
            </div>
          </motion.div>
        );
      case 1:
        return (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-4">
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                Data Summary
              </div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs">
                <div><span className="text-muted-foreground">Case:</span> {formData.caseNumber}</div>
                <div><span className="text-muted-foreground">Type:</span> Digital Evidence</div>
                <div className="col-span-2 mt-1"><span className="text-muted-foreground">Target IP:</span> {formData.deviceIP || "N/A"}</div>
                <div className="col-span-2 mt-1"><span className="text-muted-foreground">Target MAC:</span> {formData.deviceMAC || "N/A"}</div>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Required Evidence Digital Artifact</Label>
              <div className={cn(
                "relative border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center transition-all",
                file ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
              )}>
                {file ? (
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                      <FileText className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate max-w-[200px]">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button onClick={() => setFile(null)} className="p-1 hover:bg-muted rounded-full">
                      <X className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                ) : (
                  <>
                    <UploadCloud className="w-10 h-10 text-muted-foreground/50 mb-3" />
                    <p className="text-sm font-medium text-foreground">Click or drag to upload evidence file</p>
                    <p className="text-[10px] text-muted-foreground mt-1">Maximum file size: 2MB (Mainnet limit)</p>
                    <input type="file" onChange={handleFileChange} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </>
                )}
              </div>
            </div>

            <p className="text-[10px] text-muted-foreground text-center italic">
              By submitting, you declare that all gathered information is accurate and legally obtained.
              A permanent cryptographic hash will be recorded on the blockchain.
            </p>
          </motion.div>
        );
      default:
        return null;
    }
  }, [currentStep, formData, file]);

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-8 pb-12">
        {/* Page Header */}
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Submit Evidence</h1>
          <p className="text-muted-foreground">Register new evidence into the immutable chain of custody.</p>
        </div>

        {/* Stepper Wizard */}
        <div className="relative flex justify-between items-center px-4">
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-muted -z-10 -translate-y-1/2 mx-10" />
          {STEPS.map((step, i) => (
            <div key={step.id} className="flex flex-col items-center gap-2">
              <div className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-500",
                currentStep >= i
                  ? "bg-primary border-primary text-primary-foreground shadow-[0_0_20px_rgba(59,130,246,0.4)] scale-110"
                  : "bg-card/50 backdrop-blur-sm border-border/50 text-muted-foreground hover:border-primary/30"
              )}>
                {currentStep > i ? <CheckCircle2 className="w-5 h-5" /> : <step.icon className="w-4 h-4" />}
              </div>
              <span className={cn(
                "text-[10px] uppercase font-bold tracking-wider",
                currentStep >= i ? "text-primary" : "text-muted-foreground"
              )}>
                {step.title}
              </span>
            </div>
          ))}
        </div>

        {/* Form Content Cabinet */}
        <div className="relative bg-card/40 backdrop-blur-2xl border border-border/40 shadow-2xl rounded-[2rem] overflow-hidden">
          {/* Subtle Gradient Glow */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-purple-500/5 pointer-events-none" />
          <div className="relative p-8 min-h-[400px]">
            {stepContent}
          </div>

          <div className="relative px-8 py-6 bg-muted/20 border-t border-border/40 flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={prevStep}
              disabled={currentStep === 0 || isSubmitting}
              className="rounded-xl h-12 px-6 font-bold uppercase tracking-wider text-xs"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>

            {currentStep === STEPS.length - 1 ? (
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting || !file}
                className="rounded-xl h-12 px-10 shadow-[0_0_20px_rgba(59,130,246,0.3)] bg-primary hover:bg-primary/90 font-bold uppercase tracking-wider text-xs transition-all hover:scale-[1.02]"
              >
                {isSubmitting ? "Syncing..." : "Complete Submission"}
              </Button>
            ) : (
              <Button
                onClick={nextStep}
                className="rounded-xl h-12 px-8 shadow-lg shadow-primary/20 font-bold uppercase tracking-wider text-xs transition-all hover:scale-[1.02]"
              >
                Continue
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SubmitEvidence;
