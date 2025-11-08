import React from 'react';
import { useNavigate } from 'react-router-dom';
import ComplaintForm from '../components/ComplaintForm';

const ComplaintFormPage: React.FC = () => {
  const navigate = useNavigate();

  const handleSuccess = (complaint: any) => {
    // Navigate to the complaint details page
    navigate(`/complaint/${complaint.id}`, {
      state: { message: 'Complaint submitted successfully!' }
    });
  };

  const handleCancel = () => {
    navigate('/dashboard');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <ComplaintForm onSuccess={handleSuccess} onCancel={handleCancel} />
    </div>
  );
};

export default ComplaintFormPage;