import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

export default function ContactFormModal({
  isOpen,
  onClose,
  contact,
  onSuccess,
  defaultClientId = '',
  defaultClientName = '',
  defaultLocationId = '',
  defaultCategory = '',
}) {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [mainCategory, setMainCategory] = useState('Client');
  const [subCategory, setSubCategory] = useState('');
  const [formData, setFormData] = useState({
    contact_type: 'Client',
    company_name: '',
    contact_person: '',
    phone_number: '',
    physical_address: '',
    city: '',
    gstin: '',
    email: '',
    notes: '',
    google_maps_url: '',
    truck_brand: '',
    client_id: '',
    client_name: '',
    location_id: '',
    warehouse_name: '',
    designation: '',
    is_primary_for_location: false,
  });

  const [savedLocations, setSavedLocations] = useState([]);
  const [clientList, setClientList] = useState([]);

  useEffect(() => {
    if (isOpen) {
      const loadOptions = async () => {
        try {
          const [cRes, locRes] = await Promise.all([
            pb.collection('clients').getFullList({ sort: 'client_name', $autoCancel: false }).catch(() => []),
            fetch('/api/locations').then((r) => r.json()).catch(() => ({ data: [] })),
          ]);
          setClientList(cRes || []);
          setSavedLocations(Array.isArray(locRes?.data) ? locRes.data : []);
        } catch (e) {
          console.error("Error loading dropdown options:", e);
        }
      };
      loadOptions();

      const type = contact?.contact_type || (defaultCategory === 'Warehouse' ? 'Warehouse' : 'Client');
      let mainCat = 'Client';
      let subCat = '';

      if (type === 'Truck Owner' || type === 'Transporter') {
        mainCat = 'TruckOwner';
        subCat = type;
      } else if (type === 'Warehouse') {
        mainCat = 'Warehouse';
        subCat = 'Warehouse';
      } else if (type === 'Corporate') {
        mainCat = 'Client';
        subCat = 'Corporate';
      } else if (type === 'Driver' || type === 'Employee' || type === 'Supervisor' || type === 'Manager') {
        mainCat = 'Employee';
        subCat = type;
      } else if (type === 'Mechanic' || type === 'Showroom' || type === 'Spare Parts' || type === 'Electrician' || type === 'Puncture Shop' || type === 'Bodywork / Welding' || type === 'Crane / Tow Truck' || type === 'Hydraulics' || type === 'Plastics' || type === 'Washing Centre' || type === 'RTO Agent') {
        mainCat = 'Maintenance';
        subCat = type;
      } else if (type === 'Banking' || type === 'Loan Agent') {
        mainCat = 'Finance';
        subCat = type;
      } else if (type === 'Vendor') {
        mainCat = 'Vendor';
      } else if (type === 'Other') {
        mainCat = 'Other';
        subCat = 'Other';
      }

      setMainCategory(mainCat);
      setSubCategory(subCat);

      if (contact) {
        let mapUrl = contact.google_maps_url || contact.google_map_link || contact.location_url || '';
        if (!mapUrl && contact.notes) {
          const match = contact.notes.match(/\[Location:\s*(https?:\/\/[^\]]+)\]/i) || contact.notes.match(/(https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|www\.google\.com\/maps)[^\s]+)/i);
          if (match) mapUrl = match[1];
        }

        let bankName = contact.bank_name || '';
        let branchName = contact.branch_name || '';
        let ifscCode = contact.ifsc_code || '';
        let accountType = contact.account_type || '';
        let agentCompany = contact.agent_company || '';
        let loanType = contact.loan_type || '';

        if (contact.notes) {
          const finMatch = contact.notes.match(/\[Finance:\s*([^\]]+)\]/i);
          if (finMatch) {
            const parts = finMatch[1].split('|').map(s => s.trim());
            parts.forEach(p => {
              if (p.startsWith('Bank:')) bankName = bankName || p.replace('Bank:', '').trim();
              if (p.startsWith('Branch:')) branchName = branchName || p.replace('Branch:', '').trim();
              if (p.startsWith('IFSC:')) ifscCode = ifscCode || p.replace('IFSC:', '').trim();
              if (p.startsWith('Account:')) accountType = accountType || p.replace('Account:', '').trim();
              if (p.startsWith('Agency:')) agentCompany = agentCompany || p.replace('Agency:', '').trim();
              if (p.startsWith('Loan Type:')) loanType = loanType || p.replace('Loan Type:', '').trim();
            });
          }
        }

        const displayNotes = (contact.notes || '')
          .replace(/\[Location:\s*https?:\/\/[^\]]+\]/gi, '')
          .replace(/\[Finance:\s*[^\]]+\]/gi, '')
          .trim();

        setFormData({
          contact_type: type,
          company_name: contact.company_name || '',
          contact_person: contact.contact_person || '',
          phone_number: contact.phone_number || '',
          physical_address: contact.physical_address || '',
          city: contact.city || '',
          gstin: contact.gstin || '',
          email: contact.email || '',
          notes: displayNotes,
          google_maps_url: mapUrl,
          truck_brand: contact.truck_brand || '',
          warehouse_name: contact.warehouse_name || '',
          designation: contact.designation || '',
          client_id: contact.client_id || '',
          client_name: contact.client_name || '',
          location_id: contact.location_id || '',
          is_primary_for_location: Boolean(contact.is_primary_for_location),
          bank_name: bankName,
          branch_name: branchName,
          ifsc_code: ifscCode,
          account_type: accountType,
          loan_type: loanType,
          agent_company: agentCompany,
        });
      } else {
        setFormData({
          contact_type: type,
          company_name: defaultClientName || '',
          contact_person: '',
          phone_number: '',
          physical_address: '',
          city: '',
          gstin: '',
          email: '',
          notes: '',
          google_maps_url: '',
          truck_brand: '',
          warehouse_name: '',
          designation: '',
          client_id: defaultClientId || '',
          client_name: defaultClientName || '',
          location_id: defaultLocationId || '',
          is_primary_for_location: false,
          bank_name: '',
          branch_name: '',
          ifsc_code: '',
          account_type: '',
          loan_type: '',
          agent_company: ''
        });
      }
    }
  }, [isOpen, contact, defaultClientId, defaultClientName, defaultLocationId, defaultCategory]);

  const handleMainCategoryChange = (val) => {
    setMainCategory(val);
    if (val === 'TruckOwner') {
      setSubCategory('Truck Owner');
      setFormData(prev => ({ ...prev, contact_type: 'Truck Owner' }));
    } else if (val === 'Client') {
      setSubCategory('Corporate');
      setFormData(prev => ({ ...prev, contact_type: 'Client' }));
    } else if (val === 'Warehouse') {
      setSubCategory('Warehouse');
      setFormData(prev => ({ ...prev, contact_type: 'Warehouse' }));
    } else if (val === 'Vendor') {
      setSubCategory('');
      setFormData(prev => ({ ...prev, contact_type: 'Vendor' }));
    } else if (val === 'Employee') {
      setSubCategory('Driver');
      setFormData(prev => ({ ...prev, contact_type: 'Driver' }));
    } else if (val === 'Maintenance') {
      setSubCategory('Mechanic');
      setFormData(prev => ({ ...prev, contact_type: 'Mechanic' }));
    } else if (val === 'Finance') {
      setSubCategory('Banking');
      setFormData(prev => ({ ...prev, contact_type: 'Banking' }));
    } else if (val === 'Other') {
      setSubCategory('Other');
      setFormData(prev => ({ ...prev, contact_type: 'Other' }));
    }
  };

  const handleSubCategoryChange = (val) => {
    setSubCategory(val);
    setFormData(prev => ({ ...prev, contact_type: val }));
  };

  const validateForm = () => {
    if (!formData.company_name.trim()) return 'Company / Contact name is required';
    if (!formData.phone_number.trim()) return 'Phone number is required';
    if (!formData.physical_address.trim()) return 'Physical address is required';
    
    if (formData.contact_type === 'Banking' && !formData.bank_name?.trim()) {
      return 'Bank Name is required';
    }

    if (formData.contact_type === 'Loan Agent' && !formData.agent_company?.trim()) {
      return 'Agent / DSA Company is required';
    }
    
    // GSTIN is optional for all contacts (Clients, Vendors, Employees, Maintenance)
    if (formData.gstin.trim()) {
      const gstinRegex = /^[0-9A-Z]{15}$/;
      if (!gstinRegex.test(formData.gstin.toUpperCase())) {
        return 'GSTIN must be 15 alphanumeric characters';
      }
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      return 'Invalid email format';
    }

    return null;
  };

  const checkDuplicates = async () => {
    try {
      let filter = `phone_number="${formData.phone_number}"`;
      if (formData.gstin.trim()) {
        filter = `(phone_number="${formData.phone_number}" || gstin="${formData.gstin.toUpperCase()}")`;
      }
      const existing = await pb.collection('contacts').getFirstListItem(filter, { $autoCancel: false });
      
      if (existing && (!contact || existing.id !== contact.id)) {
        if (existing.phone_number === formData.phone_number) return 'A contact with this phone number already exists.';
        if (formData.gstin.trim() && existing.gstin === formData.gstin.toUpperCase()) return 'A contact with this GSTIN already exists.';
      }
      return null;
    } catch (err) {
      // 404 means no duplicate found, which is good
      if (err.status === 404) return null;
      console.error('Duplicate check error:', err);
      return null;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const error = validateForm();
    if (error) {
      toast.error(error);
      return;
    }

    setLoading(true);
    
    const duplicateError = await checkDuplicates();
    if (duplicateError) {
      toast.error(duplicateError);
      setLoading(false);
      return;
    }

    try {
      const mapsUrl = formData.google_maps_url ? formData.google_maps_url.trim() : '';

      let extraDetails = [];
      if (formData.contact_type === 'Banking') {
        if (formData.bank_name) extraDetails.push(`Bank: ${formData.bank_name}`);
        if (formData.branch_name) extraDetails.push(`Branch: ${formData.branch_name}`);
        if (formData.ifsc_code) extraDetails.push(`IFSC: ${formData.ifsc_code}`);
        if (formData.account_type) extraDetails.push(`Account: ${formData.account_type}`);
      } else if (formData.contact_type === 'Loan Agent') {
        if (formData.agent_company) extraDetails.push(`Agency: ${formData.agent_company}`);
        if (formData.loan_type) extraDetails.push(`Loan Type: ${formData.loan_type}`);
      }

      let cleanNotes = (formData.notes || '')
        .replace(/\[Location:\s*https?:\/\/[^\]]+\]/gi, '')
        .replace(/\[Finance:\s*[^\]]+\]/gi, '')
        .trim();

      if (extraDetails.length > 0) {
        const detailStr = `[Finance: ${extraDetails.join(' | ')}]`;
        cleanNotes = cleanNotes ? `${cleanNotes}\n${detailStr}` : detailStr;
      }

      if (mapsUrl) {
        cleanNotes = cleanNotes ? `${cleanNotes}\n[Location: ${mapsUrl}]` : `[Location: ${mapsUrl}]`;
      }

      let finalDesignation = formData.designation || '';
      if (formData.contact_type === 'Banking' && !finalDesignation) {
        finalDesignation = [formData.bank_name, formData.account_type].filter(Boolean).join(' - ') || 'Bank Contact';
      } else if (formData.contact_type === 'Loan Agent' && !finalDesignation) {
        finalDesignation = [formData.agent_company, formData.loan_type].filter(Boolean).join(' - ') || 'Loan Agent';
      }

      const payload = {
        contact_type: formData.contact_type || 'Banking',
        company_name: formData.company_name ? formData.company_name.trim() : '',
        contact_person: formData.contact_person ? formData.contact_person.trim() : '',
        phone_number: formData.phone_number ? formData.phone_number.trim() : '',
        physical_address: formData.physical_address ? formData.physical_address.trim() : '',
        city: formData.city ? formData.city.trim() : '',
        gstin: formData.gstin ? formData.gstin.trim().toUpperCase() : '',
        email: formData.email ? formData.email.trim() : '',
        notes: cleanNotes,
        google_maps_url: mapsUrl,
        google_map_link: mapsUrl,
        location_url: mapsUrl,
        truck_brand: formData.truck_brand || '',
        warehouse_name: formData.warehouse_name || '',
        designation: finalDesignation,
        client_id: formData.client_id || '',
        client_name: formData.client_name || '',
        location_id: formData.location_id || '',
        is_primary_for_location: Boolean(formData.is_primary_for_location),
        created_by: currentUser?.id || ''
      };

      if (contact) {
        await pb.collection('contacts').update(contact.id, payload, { $autoCancel: false });
        toast.success('Contact updated successfully');
      } else {
        await pb.collection('contacts').create(payload, { $autoCancel: false });
        toast.success('Contact created successfully');
      }
      
      onSuccess();
      onClose();
    } catch (err) {
      console.error('Failed to save contact:', err);
      toast.error(err.message || 'Failed to save contact');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px] bg-card text-card-foreground">
        <DialogHeader>
          <DialogTitle>{contact ? 'Edit Contact' : 'Add New Contact'}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>Category *</Label>
              <Select value={mainCategory} onValueChange={handleMainCategoryChange}>
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TruckOwner">Truck Owners &amp; Transporters</SelectItem>
                  <SelectItem value="Client">Client Corporate Contact</SelectItem>
                  <SelectItem value="Warehouse">Warehouse Contact</SelectItem>
                  <SelectItem value="Employee">Drivers &amp; Employees</SelectItem>
                  <SelectItem value="Maintenance">Maintenance Network</SelectItem>
                  <SelectItem value="Finance">Finance, Banking &amp; Loan Agents</SelectItem>
                  <SelectItem value="Vendor">Vendor</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Organization & Saved Location assignment for Client / Warehouse */}
            {(mainCategory === 'Warehouse' || mainCategory === 'Client') && (
              <>
                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>Organization (Client)</Label>
                  <Select
                    value={formData.client_id || '__none__'}
                    onValueChange={(val) => {
                      if (val === '__none__') {
                        setFormData(prev => ({ ...prev, client_id: '', client_name: '' }));
                        return;
                      }
                      const found = clientList.find(c => c.id === val);
                      setFormData(prev => ({
                        ...prev,
                        client_id: val,
                        client_name: found?.client_name || '',
                        company_name: prev.company_name || found?.company_name || found?.client_name || '',
                      }));
                    }}
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Link to organization" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">None / Standalone</SelectItem>
                      {clientList.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.client_name} {c.company_name && c.company_name !== c.client_name ? `(${c.company_name})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>Saved Location (Location Directory)</Label>
                  <Select
                    value={formData.location_id || '__none__'}
                    onValueChange={(val) => {
                      if (val === '__none__') {
                        setFormData(prev => ({ ...prev, location_id: '' }));
                        return;
                      }
                      const loc = savedLocations.find(l => l.id === val);
                      if (!loc) return;
                      const mapLink = loc.lat && loc.lng
                        ? `https://www.google.com/maps?q=${loc.lat},${loc.lng}`
                        : '';
                      const linkedClient = !formData.client_id && loc.linked_client_id
                        ? clientList.find(c => c.id === loc.linked_client_id)
                        : null;
                      setFormData(prev => ({
                        ...prev,
                        location_id: loc.id,
                        warehouse_name: loc.name || prev.warehouse_name,
                        city: loc.city || prev.city,
                        physical_address: prev.physical_address || [loc.address, loc.city, loc.state, loc.pincode].filter(Boolean).join(', '),
                        google_maps_url: prev.google_maps_url || mapLink,
                        ...(linkedClient ? {
                          client_id: linkedClient.id,
                          client_name: linkedClient.client_name || '',
                          company_name: prev.company_name || linkedClient.company_name || linkedClient.client_name || '',
                        } : {}),
                      }));
                    }}
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Assign to saved location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">No saved location linked</SelectItem>
                      {savedLocations
                        .slice()
                        .sort((a, b) => {
                          const aMatch = formData.client_id && a.linked_client_id === formData.client_id ? 0 : 1;
                          const bMatch = formData.client_id && b.linked_client_id === formData.client_id ? 0 : 1;
                          return aMatch - bMatch || String(a.name).localeCompare(String(b.name));
                        })
                        .map((loc) => (
                          <SelectItem key={loc.id} value={loc.id}>
                            {loc.name}{loc.city ? ` — ${loc.city}` : ''} [{loc.category}]
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>Contact Person Name</Label>
                  <Input
                    value={formData.contact_person}
                    onChange={(e) => setFormData(prev => ({ ...prev, contact_person: e.target.value }))}
                    placeholder="e.g. Ramesh Kumar"
                    className="bg-background"
                  />
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>{mainCategory === 'Warehouse' ? 'Warehouse / Branch Name' : 'Branch / Office Name'}</Label>
                  <Input
                    value={formData.warehouse_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, warehouse_name: e.target.value }))}
                    placeholder="e.g. Hubli ITC Warehouse"
                    className="bg-background"
                  />
                </div>

                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>Designation / Role</Label>
                  <Input
                    value={formData.designation}
                    onChange={(e) => setFormData(prev => ({ ...prev, designation: e.target.value }))}
                    placeholder="e.g. Warehouse Manager / Dispatch"
                    className="bg-background"
                  />
                </div>

                <div className="flex items-center gap-2 col-span-2 sm:col-span-1 pt-6">
                  <input
                    id="isPrimaryForLoc"
                    type="checkbox"
                    checked={Boolean(formData.is_primary_for_location)}
                    onChange={(e) => setFormData(prev => ({ ...prev, is_primary_for_location: e.target.checked }))}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  <Label htmlFor="isPrimaryForLoc" className="text-xs cursor-pointer">
                    Primary contact for this location
                  </Label>
                </div>
              </>
            )}

            {/* Conditionally show Sub-category */}
            {(mainCategory === 'TruckOwner' || mainCategory === 'Employee' || mainCategory === 'Maintenance' || mainCategory === 'Finance' || mainCategory === 'Other') && (
              <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                <Label>Sub-Category *</Label>
                <Select value={subCategory} onValueChange={handleSubCategoryChange}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select sub-category" />
                  </SelectTrigger>
                  <SelectContent>
                    {mainCategory === 'TruckOwner' ? (
                      <>
                        <SelectItem value="Truck Owner">Truck Owner (Fleet / Vehicle Owner)</SelectItem>
                        <SelectItem value="Transporter">Transporter (Subcontractor / Agency)</SelectItem>
                      </>
                    ) : mainCategory === 'Employee' ? (
                      <>
                        <SelectItem value="Driver">Driver</SelectItem>
                        <SelectItem value="Supervisor">Supervisor</SelectItem>
                        <SelectItem value="Manager">Manager</SelectItem>
                        <SelectItem value="Employee">Employee / Staff</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </>
                    ) : mainCategory === 'Maintenance' ? (
                      <>
                        <SelectItem value="Mechanic">Mechanic</SelectItem>
                        <SelectItem value="Electrician">Electrician</SelectItem>
                        <SelectItem value="Puncture Shop">Puncture / Puncher Shop</SelectItem>
                        <SelectItem value="Showroom">Showroom / Service Centre</SelectItem>
                        <SelectItem value="Spare Parts">Spare Parts Shop</SelectItem>
                        <SelectItem value="Bodywork / Welding">Bodywork / Welding</SelectItem>
                        <SelectItem value="Crane / Tow Truck">Crane / Tow Truck / Recovery</SelectItem>
                        <SelectItem value="Hydraulics">Hydraulics &amp; Plastics</SelectItem>
                        <SelectItem value="Washing Centre">Washing Centre / Water Wash</SelectItem>
                        <SelectItem value="RTO Agent">RTO Agent / Compliance</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </>
                    ) : mainCategory === 'Finance' ? (
                      <>
                        <SelectItem value="Banking">Bank Employee / Contact</SelectItem>
                        <SelectItem value="Loan Agent">Loan Agent / DSA</SelectItem>
                      </>
                    ) : (
                      <SelectItem value="Other">Other</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {/* Banking-specific fields */}
            {formData.contact_type === 'Banking' && (
              <>
                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>Bank Name *</Label>
                  <Input
                    value={formData.bank_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, bank_name: e.target.value }))}
                    placeholder="e.g. State Bank of India"
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>Branch Name</Label>
                  <Input
                    value={formData.branch_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, branch_name: e.target.value }))}
                    placeholder="e.g. Bhiwandi Main Branch"
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>IFSC Code</Label>
                  <Input
                    value={formData.ifsc_code}
                    onChange={(e) => setFormData(prev => ({ ...prev, ifsc_code: e.target.value.toUpperCase() }))}
                    placeholder="e.g. SBIN0001234"
                    className="bg-background uppercase"
                    maxLength={11}
                  />
                </div>
                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>Account / Service Type</Label>
                  <Select value={formData.account_type || ''} onValueChange={(v) => setFormData(prev => ({ ...prev, account_type: v }))}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Current Account">Current Account</SelectItem>
                      <SelectItem value="Savings Account">Savings Account</SelectItem>
                      <SelectItem value="CC / OD Account">CC / OD Account</SelectItem>
                      <SelectItem value="Trade Finance">Trade Finance</SelectItem>
                      <SelectItem value="Vehicle Finance">Vehicle Finance</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* Loan Agent-specific fields */}
            {formData.contact_type === 'Loan Agent' && (
              <>
                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>Agent / DSA Company</Label>
                  <Input
                    value={formData.agent_company}
                    onChange={(e) => setFormData(prev => ({ ...prev, agent_company: e.target.value }))}
                    placeholder="e.g. Bajaj Finserv DSA"
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                  <Label>Loan Type</Label>
                  <Select value={formData.loan_type || ''} onValueChange={(v) => setFormData(prev => ({ ...prev, loan_type: v }))}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select loan type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Vehicle / Truck Loan">Vehicle / Truck Loan</SelectItem>
                      <SelectItem value="Business Loan">Business Loan</SelectItem>
                      <SelectItem value="Working Capital">Working Capital</SelectItem>
                      <SelectItem value="Equipment Finance">Equipment Finance</SelectItem>
                      <SelectItem value="Personal Loan">Personal Loan</SelectItem>
                      <SelectItem value="Overdraft / CC">Overdraft / CC</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
            
            {/* Conditionally show Truck Brand if Mechanic is selected */}
            {formData.contact_type === 'Mechanic' && (
              <div className="space-y-2 col-span-2 sm:col-span-1 animate-in fade-in duration-200">
                <Label>Truck Brand *</Label>
                <Select 
                  value={formData.truck_brand || 'Common'} 
                  onValueChange={(val) => setFormData(prev => ({ ...prev, truck_brand: val }))}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select brand" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Ashok Leyland">Ashok Leyland</SelectItem>
                    <SelectItem value="Tata">Tata</SelectItem>
                    <SelectItem value="Eicher">Eicher</SelectItem>
                    <SelectItem value="Bharat Benz">Bharat Benz</SelectItem>
                    <SelectItem value="Mahindra">Mahindra</SelectItem>
                    <SelectItem value="Common">Common (All Brands)</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            
             <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>GSTIN (Optional)</Label>
              <Input 
                value={formData.gstin} 
                onChange={(e) => setFormData(prev => ({ ...prev, gstin: e.target.value.toUpperCase() }))} 
                placeholder="15 chars alphanumeric"
                className="bg-background uppercase"
                maxLength={15}
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label>Company / Full Name *</Label>
              <Input 
                value={formData.company_name} 
                onChange={(e) => setFormData(prev => ({ ...prev, company_name: e.target.value }))} 
                placeholder="Enter name"
                className="bg-background"
              />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>Phone Number *</Label>
              <Input 
                value={formData.phone_number} 
                onChange={(e) => setFormData(prev => ({ ...prev, phone_number: e.target.value }))} 
                placeholder="e.g. 9876543210"
                className="bg-background"
              />
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label>Email Address</Label>
              <Input 
                type="email"
                value={formData.email} 
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))} 
                placeholder="Optional"
                className="bg-background"
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label>Physical Address *</Label>
              <Textarea 
                value={formData.physical_address} 
                onChange={(e) => setFormData(prev => ({ ...prev, physical_address: e.target.value }))} 
                placeholder="Full address"
                className="bg-background resize-none h-20"
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label>Google Maps Location (URL)</Label>
              <Input 
                value={formData.google_maps_url} 
                onChange={(e) => setFormData(prev => ({ ...prev, google_maps_url: e.target.value }))} 
                placeholder="Paste Google Maps link (e.g. https://maps.app.goo.gl/...)"
                className="bg-background"
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label>Notes</Label>
              <Input 
                value={formData.notes} 
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))} 
                placeholder="Optional notes"
                className="bg-background"
              />
            </div>
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {contact ? 'Update Contact' : 'Save Contact'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}