import { useState, useEffect } from "react";
import { apiRequest } from "../utils/api";
import { Save, Plus, Trash2, ArrowUp, ArrowDown, GripVertical, Settings2 } from "lucide-react";
import Button from "../components/Button";

export default function IntakeSettings() {
  const [stages, setStages] = useState([]);
  const [competencies, setCompetencies] = useState([]);
  const [formSchema, setFormSchema] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const res = await apiRequest("/api/intake/settings");
      setStages(res.stages || []);
      setCompetencies(res.competencies || []);
      setFormSchema(res.form_schema || []);
    } catch (err) {
      console.error(err);
      alert("Failed to load settings.");
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      await apiRequest("/api/intake/settings", {
        method: "PUT",
        body: JSON.stringify({ stages, competencies, form_schema: formSchema })
      });
      alert("Intake Settings saved successfully.");
    } catch (err) {
      console.error(err);
      alert("Failed to save settings: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // --- STAGES MANAGER ---
  const addStage = () => {
    const name = prompt("Enter new stage name:");
    if (name && !stages.includes(name.toLowerCase())) {
      setStages([...stages, name.toLowerCase()]);
    }
  };
  const removeStage = (index) => {
    const stage = stages[index];
    if (['pending', 'accepted', 'rejected'].includes(stage)) {
      alert("Cannot remove core system stages.");
      return;
    }
    setStages(stages.filter((_, i) => i !== index));
  };
  const moveStage = (index, dir) => {
    if (index + dir < 0 || index + dir >= stages.length) return;
    const newStages = [...stages];
    const temp = newStages[index];
    newStages[index] = newStages[index + dir];
    newStages[index + dir] = temp;
    setStages(newStages);
  };

  // --- COMPETENCIES MANAGER ---
  const addCompetency = () => {
    const name = prompt("Enter new competency (e.g. Problem Solving):");
    if (name && !competencies.includes(name)) {
      setCompetencies([...competencies, name]);
    }
  };
  const removeCompetency = (index) => {
    setCompetencies(competencies.filter((_, i) => i !== index));
  };

  // --- FORM BUILDER ---
  const addFormField = () => {
    const fieldId = prompt("Enter unique field ID (e.g. github_url):");
    if (!fieldId) return;
    setFormSchema([...formSchema, { id: fieldId, label: fieldId, type: "text", required: false, dependsOn: null }]);
  };
  
  const updateFormField = (index, updates) => {
    const newSchema = [...formSchema];
    newSchema[index] = { ...newSchema[index], ...updates };
    setFormSchema(newSchema);
  };

  const removeFormField = (index) => {
    setFormSchema(formSchema.filter((_, i) => i !== index));
  };

  if (isLoading) return <div className="p-4 text-zinc-500">Loading settings...</div>;

  return (
    <div className="flex flex-col gap-8 text-left mt-6 border-t border-zinc-900 pt-8">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold tracking-widest text-zinc-400 uppercase flex items-center gap-2">
          <Settings2 size={16} className="text-purple-500" /> Advanced Intake Configurator
        </h3>
        <Button 
          title={isSaving ? "Saving..." : "Save Configuration"} 
          onClick={saveSettings} 
          leftIcon={<Save size={16} />}
          containerClass="bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 py-2 border-purple-500/20"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stages Manager */}
        <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-bold text-white uppercase text-xs tracking-wider">Pipeline Stages</h4>
            <button onClick={addStage} className="text-zinc-400 hover:text-white flex items-center gap-1 text-xs"><Plus size={14}/> Add</button>
          </div>
          <div className="flex flex-col gap-2">
            {stages.map((stage, i) => (
              <div key={i} className="flex items-center justify-between bg-zinc-900/50 p-3 rounded-lg border border-zinc-800/50 group">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => moveStage(i, -1)} className="text-zinc-500 hover:text-white"><ArrowUp size={12}/></button>
                    <button onClick={() => moveStage(i, 1)} className="text-zinc-500 hover:text-white"><ArrowDown size={12}/></button>
                  </div>
                  <span className={`font-mono text-sm ${['pending','accepted','rejected'].includes(stage) ? 'text-zinc-500' : 'text-blue-400 font-bold'}`}>
                    {stage.toUpperCase()}
                  </span>
                </div>
                {!['pending','accepted','rejected'].includes(stage) && (
                  <button onClick={() => removeStage(i)} className="text-red-400/50 hover:text-red-400"><Trash2 size={14}/></button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Competencies Manager */}
        <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-bold text-white uppercase text-xs tracking-wider">Competency Scales</h4>
            <button onClick={addCompetency} className="text-zinc-400 hover:text-white flex items-center gap-1 text-xs"><Plus size={14}/> Add</button>
          </div>
          <p className="text-xs text-zinc-500 mb-4">Reviewers can rate candidates 1-5 stars on these metrics.</p>
          <div className="flex flex-col gap-2">
            {competencies.map((comp, i) => (
              <div key={i} className="flex items-center justify-between bg-zinc-900/50 p-3 rounded-lg border border-zinc-800/50">
                <span className="font-bold text-sm text-yellow-400">{comp}</span>
                <button onClick={() => removeCompetency(i)} className="text-red-400/50 hover:text-red-400"><Trash2 size={14}/></button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dynamic Form Builder */}
      <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h4 className="font-bold text-white uppercase text-xs tracking-wider">Application Form Builder</h4>
            <p className="text-xs text-zinc-500 mt-1">Add custom fields and conditional logic for the public recruitment application form.</p>
          </div>
          <button onClick={addFormField} className="bg-zinc-900 text-white px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs font-bold hover:bg-zinc-800">
            <Plus size={14}/> Add Field
          </button>
        </div>
        
        <div className="flex flex-col gap-4">
          {formSchema.length === 0 ? (
            <div className="text-center p-8 text-zinc-500 border border-dashed border-zinc-800 rounded-xl">No custom fields defined.</div>
          ) : (
            formSchema.map((field, i) => (
              <div key={i} className="bg-zinc-900/30 p-4 rounded-xl border border-zinc-800 flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-zinc-800/50 pb-2">
                  <div className="flex items-center gap-2">
                    <GripVertical size={14} className="text-zinc-600" />
                    <span className="font-mono text-zinc-300 text-xs">{field.id}</span>
                  </div>
                  <button onClick={() => removeFormField(i)} className="text-red-400/50 hover:text-red-400"><Trash2 size={14}/></button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-zinc-500">Label</label>
                    <input 
                      type="text" 
                      value={field.label} 
                      onChange={e => updateFormField(i, { label: e.target.value })}
                      className="bg-black border border-zinc-800 rounded p-1.5 text-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-zinc-500">Type</label>
                    <select 
                      value={field.type} 
                      onChange={e => updateFormField(i, { type: e.target.value })}
                      className="bg-black border border-zinc-800 rounded p-1.5 text-white"
                    >
                      <option value="text">Text (Short)</option>
                      <option value="textarea">Textarea (Long)</option>
                      <option value="url">URL</option>
                      <option value="select">Dropdown</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-zinc-500">Required?</label>
                    <select 
                      value={field.required ? 'yes' : 'no'} 
                      onChange={e => updateFormField(i, { required: e.target.value === 'yes' })}
                      className="bg-black border border-zinc-800 rounded p-1.5 text-white"
                    >
                      <option value="no">No</option>
                      <option value="yes">Yes</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-zinc-500">Depends On (Condition)</label>
                    <input 
                      type="text" 
                      placeholder='e.g. {"field":"department_primary","value":"dev"}'
                      value={field.dependsOn ? JSON.stringify(field.dependsOn) : ''} 
                      onChange={e => {
                        try {
                          updateFormField(i, { dependsOn: e.target.value ? JSON.parse(e.target.value) : null })
                        } catch(e) { /* typing */ }
                      }}
                      className="bg-black border border-zinc-800 rounded p-1.5 text-zinc-400 text-xs font-mono"
                    />
                  </div>
                </div>
                
                {field.type === 'select' && (
                  <div className="flex flex-col gap-1 mt-2">
                    <label className="text-xs text-zinc-500">Dropdown Options (comma separated)</label>
                    <input 
                      type="text" 
                      value={(field.options || []).join(',')} 
                      onChange={e => updateFormField(i, { options: e.target.value.split(',').map(s=>s.trim()) })}
                      className="bg-black border border-zinc-800 rounded p-1.5 text-white text-xs"
                    />
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
