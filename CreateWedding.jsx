import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Steps,
  Form,
  Input,
  DatePicker,
  Select,
  InputNumber,
  Button,
  message,
  Result,
  ConfigProvider,
  theme,
} from "antd";
import {
  HeartOutlined,
  EnvironmentOutlined,
  DollarOutlined,
  FileTextOutlined,
  CheckCircleOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  SaveOutlined,
} from "@ant-design/icons";

const { TextArea } = Input;
const { Option } = Select;

const DESTINATIONS = [
  { value: "Santorini, Greece", label: "Santorini, Greece" },
  { value: "Tuscany, Italy", label: "Tuscany, Italy" },
  { value: "Amalfi Coast, Italy", label: "Amalfi Coast, Italy" },
  { value: "Paris, France", label: "Paris, France" },
  { value: "Château de Chambord, France", label: "Château de Chambord, France" },
  { value: "Maldives", label: "Maldives" },
  { value: "Swiss Alps, Switzerland", label: "Swiss Alps, Switzerland" },
  { value: "Bali, Indonesia", label: "Bali, Indonesia" },
  { value: "Amalfi Coast, Italy", label: "Amalfi Coast, Italy" },
  { value: "Lake Como, Italy", label: "Lake Como, Italy" },
  { value: "Provence, France", label: "Provence, France" },
  { value: "Maui, Hawaii", label: "Maui, Hawaii" },
  { value: "Tulum, Mexico", label: "Tulum, Mexico" },
  { value: "Cappadocia, Turkey", label: "Cappadocia, Turkey" },
];

const PACKAGES = [
  {
    value: "intimate",
    label: "Intimate Affair",
    desc: "Up to 50 guests • Essential décor • 4-hour reception",
    price: "$15,000 – $35,000",
  },
  {
    value: "classic",
    label: "Classic Elegance",
    desc: "Up to 150 guests • Premium décor • Full-day coordination",
    price: "$40,000 – $85,000",
  },
  {
    value: "luxury",
    label: "Luxury Grand",
    desc: "Up to 300 guests • Bespoke design • Multi-day celebration",
    price: "$90,000 – $200,000",
  },
  {
    value: "royal",
    label: "Royal Experience",
    desc: "Unlimited guests • Couture everything • Destination takeover",
    price: "$250,000+",
  },
];

const STEP_ITEMS = [
  { title: "Couple", icon: <HeartOutlined /> },
  { title: "Venue & Date", icon: <EnvironmentOutlined /> },
  { title: "Budget & Package", icon: <DollarOutlined /> },
  { title: "Details", icon: <FileTextOutlined /> },
];

function CreateWedding() {
  const [currentStep, setCurrentStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [form] = Form.useForm();
  const navigate = useNavigate();

  const next = async () => {
    try {
      const fieldsForStep = getFieldsForStep(currentStep);
      await form.validateFields(fieldsForStep);
      setCurrentStep(currentStep + 1);
    } catch {
      // validation errors shown by Ant Design
    }
  };

  const prev = () => {
    setCurrentStep(currentStep - 1);
  };

  const getFieldsForStep = (step) => {
    switch (step) {
      case 0:
        return ["brideName", "groomName", "weddingName"];
      case 1:
        return ["weddingDate", "destination"];
      case 2:
        return ["budget", "package"];
      case 3:
        return [];
      default:
        return [];
    }
  };

  const handleSubmit = async () => {
    try {
      await form.validateFields();
      const values = form.getFieldsValue(true);
      console.log("Wedding created:", values);
      message.success("Wedding created successfully!");
      setSubmitted(true);
    } catch {
      message.error("Please fill in all required fields.");
    }
  };

  if (submitted) {
    return (
      <div className="create-wedding-page">
        <div className="wedding-accent-bar" />
        <ConfigProvider
          theme={{
            algorithm: theme.darkAlgorithm,
            token: {
              colorPrimary: "#6366f1",
              borderRadius: 12,
              fontFamily: "Inter, -apple-system, sans-serif",
            },
          }}
        >
          <div className="cwf-success-card">
            <Result
              icon={<CheckCircleOutlined style={{ color: "#6366f1" }} />}
              title={
                <span style={{ color: "var(--slate-100)" }}>
                  Wedding Created Successfully!
                </span>
              }
              subTitle={
                <span style={{ color: "var(--slate-400)" }}>
                  The wedding has been added to your portfolio. You can now manage
                  it from the Wedding List.
                </span>
              }
              extra={[
                <Button
                  key="list"
                  type="primary"
                  size="large"
                  onClick={() => navigate("/weddings")}
                  style={{
                    background:
                      "linear-gradient(135deg, var(--indigo-500), var(--indigo-600))",
                    border: "none",
                    height: 44,
                    borderRadius: 10,
                    fontWeight: 600,
                  }}
                >
                  View Wedding List
                </Button>,
                <Button
                  key="another"
                  size="large"
                  onClick={() => {
                    form.resetFields();
                    setCurrentStep(0);
                    setSubmitted(false);
                  }}
                  style={{
                    background: "var(--glass-bg)",
                    border: "1px solid var(--glass-border)",
                    color: "var(--slate-300)",
                    height: 44,
                    borderRadius: 10,
                    fontWeight: 600,
                  }}
                >
                  Create Another
                </Button>,
              ]}
            />
          </div>
        </ConfigProvider>
      </div>
    );
  }

  return (
    <div className="create-wedding-page">
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 8,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <h2
            style={{
              color: "var(--slate-100)",
              fontSize: 22,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 6,
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--indigo-400)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            Create Wedding
          </h2>
          <p style={{ color: "var(--slate-500)", fontSize: 13 }}>
            Design a new luxury wedding celebration step by step.
          </p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => navigate("/weddings")}
          style={{ display: "flex", alignItems: "center", gap: 6 }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Back to List
        </button>
      </div>

      <div className="wedding-accent-bar" />

      <ConfigProvider
        theme={{
          algorithm: theme.darkAlgorithm,
          token: {
            colorPrimary: "#6366f1",
            borderRadius: 12,
            fontFamily: "Inter, -apple-system, sans-serif",
            colorBgContainer: "rgba(30, 41, 59, 0.6)",
            colorBgElevated: "#1e293b",
            colorBorder: "rgba(148, 163, 184, 0.15)",
            colorText: "#e2e8f0",
            colorTextSecondary: "#94a3b8",
            colorTextPlaceholder: "#64748b",
            controlHeight: 44,
            fontSize: 14,
          },
          components: {
            Steps: {
              colorPrimary: "#6366f1",
              colorTextDescription: "#94a3b8",
              navArrowColor: "#475569",
            },
            Input: {
              activeBorderColor: "#6366f1",
              hoverBorderColor: "#818cf8",
              colorBgContainer: "rgba(15, 23, 42, 0.5)",
            },
            Select: {
              colorBgContainer: "rgba(15, 23, 42, 0.5)",
              optionActiveBg: "rgba(99, 102, 241, 0.15)",
              optionSelectedBg: "rgba(99, 102, 241, 0.25)",
            },
            DatePicker: {
              colorBgContainer: "rgba(15, 23, 42, 0.5)",
            },
            InputNumber: {
              colorBgContainer: "rgba(15, 23, 42, 0.5)",
            },
          },
        }}
      >
        {/* Steps indicator */}
        <div className="cwf-steps-container">
          <Steps
            current={currentStep}
            items={STEP_ITEMS}
            size="small"
            style={{ maxWidth: 600, margin: "0 auto" }}
          />
        </div>

        {/* Form card */}
        <div className="cwf-form-card">
          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            autoComplete="off"
          >
            {/* Step 0: Couple Details */}
            <div style={{ display: currentStep === 0 ? "block" : "none" }}>
              <div className="cwf-step-header">
                <HeartOutlined
                  style={{ fontSize: 20, color: "var(--indigo-400)" }}
                />
                <div>
                  <h3 className="cwf-step-title">Couple Details</h3>
                  <p className="cwf-step-subtitle">
                    Enter the names of the bride and groom, and give the wedding
                    a memorable name.
                  </p>
                </div>
              </div>

              <div className="cwf-field-grid">
                <Form.Item
                  name="brideName"
                  label={
                    <span className="cwf-label">
                      Bride Name <span className="cwf-required">*</span>
                    </span>
                  }
                  rules={[
                    { required: true, message: "Please enter the bride's name" },
                    { min: 2, message: "Name must be at least 2 characters" },
                  ]}
                >
                  <Input
                    placeholder="e.g. Isabella Monroe"
                    prefix={
                      <span style={{ color: "var(--rose-400)", marginRight: 4 }}>
                        ♀
                      </span>
                    }
                  />
                </Form.Item>

                <Form.Item
                  name="groomName"
                  label={
                    <span className="cwf-label">
                      Groom Name <span className="cwf-required">*</span>
                    </span>
                  }
                  rules={[
                    { required: true, message: "Please enter the groom's name" },
                    { min: 2, message: "Name must be at least 2 characters" },
                  ]}
                >
                  <Input
                    placeholder="e.g. Alexander Whitfield"
                    prefix={
                      <span
                        style={{ color: "var(--sky-500)", marginRight: 4 }}
                      >
                        ♂
                      </span>
                    }
                  />
                </Form.Item>
              </div>

              <Form.Item
                name="weddingName"
                label={
                  <span className="cwf-label">
                    Wedding Name <span className="cwf-required">*</span>
                  </span>
                }
                rules={[
                  {
                    required: true,
                    message: "Please give the wedding a name",
                  },
                  { min: 3, message: "Name must be at least 3 characters" },
                ]}
              >
                <Input placeholder="e.g. The Grand Rosewood Affair" />
              </Form.Item>
            </div>

            {/* Step 1: Venue & Date */}
            <div style={{ display: currentStep === 1 ? "block" : "none" }}>
              <div className="cwf-step-header">
                <EnvironmentOutlined
                  style={{ fontSize: 20, color: "var(--indigo-400)" }}
                />
                <div>
                  <h3 className="cwf-step-title">Venue & Date</h3>
                  <p className="cwf-step-subtitle">
                    Choose the perfect destination and set the date for the
                    celebration.
                  </p>
                </div>
              </div>

              <Form.Item
                name="weddingDate"
                label={
                  <span className="cwf-label">
                    Wedding Date <span className="cwf-required">*</span>
                  </span>
                }
                rules={[
                  {
                    required: true,
                    message: "Please select the wedding date",
                  },
                ]}
              >
                <DatePicker
                  style={{ width: "100%" }}
                  format="MMMM D, YYYY"
                  placeholder="Select wedding date"
                  size="large"
                />
              </Form.Item>

              <Form.Item
                name="destination"
                label={
                  <span className="cwf-label">
                    Destination <span className="cwf-required">*</span>
                  </span>
                }
                rules={[
                  { required: true, message: "Please select a destination" },
                ]}
              >
                <Select
                  placeholder="Choose a dream destination"
                  showSearch
                  optionFilterProp="label"
                  size="large"
                  options={DESTINATIONS}
                />
              </Form.Item>

              <Form.Item name="venue" label={<span className="cwf-label">Venue Name</span>}>
                <Input placeholder="e.g. Villa Ephrussi de Rothschild" />
              </Form.Item>
            </div>

            {/* Step 2: Budget & Package */}
            <div style={{ display: currentStep === 2 ? "block" : "none" }}>
              <div className="cwf-step-header">
                <DollarOutlined
                  style={{ fontSize: 20, color: "var(--indigo-400)" }}
                />
                <div>
                  <h3 className="cwf-step-title">Budget & Package</h3>
                  <p className="cwf-step-subtitle">
                    Set the budget and select a wedding package that fits the
                    vision.
                  </p>
                </div>
              </div>

              <Form.Item
                name="budget"
                label={
                  <span className="cwf-label">
                    Budget (USD) <span className="cwf-required">*</span>
                  </span>
                }
                rules={[
                  { required: true, message: "Please enter the budget" },
                  {
                    type: "number",
                    min: 1000,
                    message: "Budget must be at least $1,000",
                  },
                ]}
              >
                <InputNumber
                  style={{ width: "100%" }}
                  placeholder="e.g. 150000"
                  size="large"
                  formatter={(value) =>
                    `$ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                  }
                  parser={(value) => value.replace(/\$\s?|(,*)/g, "")}
                  min={0}
                />
              </Form.Item>

              <Form.Item
                name="package"
                label={
                  <span className="cwf-label">
                    Package <span className="cwf-required">*</span>
                  </span>
                }
                rules={[
                  { required: true, message: "Please select a package" },
                ]}
              >
                <Select placeholder="Choose a wedding package" size="large">
                  {PACKAGES.map((pkg) => (
                    <Option key={pkg.value} value={pkg.value}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontWeight: 600,
                              color: "var(--slate-200)",
                            }}
                          >
                            {pkg.label}
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              color: "var(--slate-500)",
                            }}
                          >
                            {pkg.desc}
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: 12,
                            color: "var(--indigo-400)",
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            marginLeft: 12,
                          }}
                        >
                          {pkg.price}
                        </span>
                      </div>
                    </Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                name="guestCount"
                label={<span className="cwf-label">Estimated Guests</span>}
              >
                <InputNumber
                  style={{ width: "100%" }}
                  placeholder="e.g. 200"
                  size="large"
                  min={1}
                  max={5000}
                />
              </Form.Item>
            </div>

            {/* Step 3: Additional Details */}
            <div style={{ display: currentStep === 3 ? "block" : "none" }}>
              <div className="cwf-step-header">
                <FileTextOutlined
                  style={{ fontSize: 20, color: "var(--indigo-400)" }}
                />
                <div>
                  <h3 className="cwf-step-title">Additional Details</h3>
                  <p className="cwf-step-subtitle">
                    Add any special notes, preferences, or requirements for this
                    wedding.
                  </p>
                </div>
              </div>

              <Form.Item
                name="notes"
                label={<span className="cwf-label">Notes & Special Requests</span>}
              >
                <TextArea
                  rows={5}
                  placeholder="Any dietary restrictions, special décor requests, cultural traditions, accessibility needs..."
                  showCount
                  maxLength={1000}
                  style={{ resize: "vertical" }}
                />
              </Form.Item>

              <Form.Item
                name="weddingStyle"
                label={<span className="cwf-label">Wedding Style</span>}
              >
                <Select
                  placeholder="Choose a style"
                  size="large"
                  options={[
                    { value: "modern", label: "Modern Minimalist" },
                    { value: "classic", label: "Classic Traditional" },
                    { value: "bohemian", label: "Bohemian Chic" },
                    { value: "vintage", label: "Vintage Romance" },
                    { value: "garden", label: "Garden & Floral" },
                    { value: "beach", label: "Beach & Coastal" },
                    { value: "royal", label: "Royal & Regal" },
                    { value: "rustic", label: "Rustic Elegance" },
                  ]}
                />
              </Form.Item>

              <Form.Item
                name="colorScheme"
                label={<span className="cwf-label">Color Scheme</span>}
              >
                <Input placeholder="e.g. Ivory, Gold & Blush Pink" />
              </Form.Item>

              {/* Review summary */}
              <div className="cwf-review-summary">
                <h4
                  style={{
                    color: "var(--slate-200)",
                    fontSize: 14,
                    fontWeight: 600,
                    marginBottom: 12,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <CheckCircleOutlined
                    style={{ color: "var(--emerald-400)" }}
                  />
                  Review Summary
                </h4>
                <ReviewRow
                  label="Couple"
                  value={`${form.getFieldValue("brideName") || "—"} & ${form.getFieldValue("groomName") || "—"}`}
                />
                <ReviewRow
                  label="Wedding"
                  value={form.getFieldValue("weddingName") || "—"}
                />
                <ReviewRow
                  label="Date"
                  value={
                    form.getFieldValue("weddingDate")
                      ? form
                          .getFieldValue("weddingDate")
                          .format("MMMM D, YYYY")
                      : "—"
                  }
                />
                <ReviewRow
                  label="Destination"
                  value={form.getFieldValue("destination") || "—"}
                />
                <ReviewRow
                  label="Budget"
                  value={
                    form.getFieldValue("budget")
                      ? `$${Number(form.getFieldValue("budget")).toLocaleString()}`
                      : "—"
                  }
                />
                <ReviewRow
                  label="Package"
                  value={
                    PACKAGES.find(
                      (p) => p.value === form.getFieldValue("package")
                    )?.label || "—"
                  }
                />
              </div>
            </div>
          </Form>

          {/* Navigation buttons */}
          <div className="cwf-nav-buttons">
            {currentStep > 0 && (
              <Button
                size="large"
                onClick={prev}
                icon={<ArrowLeftOutlined />}
                style={{
                  background: "var(--glass-bg)",
                  border: "1px solid var(--glass-border)",
                  color: "var(--slate-300)",
                  height: 44,
                  borderRadius: 10,
                  fontWeight: 600,
                }}
              >
                Previous
              </Button>
            )}
            <div style={{ flex: 1 }} />
            {currentStep < STEP_ITEMS.length - 1 && (
              <Button
                type="primary"
                size="large"
                onClick={next}
                style={{
                  background:
                    "linear-gradient(135deg, var(--indigo-500), var(--indigo-600))",
                  border: "none",
                  height: 44,
                  borderRadius: 10,
                  fontWeight: 600,
                  boxShadow: "0 4px 16px rgba(99, 102, 241, 0.25)",
                }}
              >
                Next Step <ArrowRightOutlined />
              </Button>
            )}
            {currentStep === STEP_ITEMS.length - 1 && (
              <Button
                type="primary"
                size="large"
                onClick={handleSubmit}
                icon={<SaveOutlined />}
                style={{
                  background:
                    "linear-gradient(135deg, var(--emerald-500), #059669)",
                  border: "none",
                  height: 44,
                  borderRadius: 10,
                  fontWeight: 600,
                  boxShadow: "0 4px 16px rgba(16, 185, 129, 0.25)",
                }}
              >
                Create Wedding
              </Button>
            )}
          </div>

          {/* Step progress indicator */}
          <div className="cwf-progress-bar">
            <div
              className="cwf-progress-fill"
              style={{
                width: `${((currentStep + 1) / STEP_ITEMS.length) * 100}%`,
              }}
            />
          </div>
        </div>
      </ConfigProvider>
    </div>
  );
}

function ReviewRow({ label, value }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        padding: "8px 0",
        borderBottom: "1px solid rgba(148, 163, 184, 0.06)",
      }}
    >
      <span style={{ color: "var(--slate-500)", fontSize: 13 }}>{label}</span>
      <span
        style={{
          color: "var(--slate-200)",
          fontSize: 13,
          fontWeight: 500,
          textAlign: "right",
        }}
      >
        {value}
      </span>
    </div>
  );
}

export default CreateWedding;
