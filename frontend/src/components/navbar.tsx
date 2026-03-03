import React from "react";

export function Navbar() {
  return (
    <nav className="bg-gray-800 text-white shadow-lg w-full">
      <div className="container mx-auto flex items-center py-4 px-6 justify-between">
        {/* Logo */}
        <div className="text-2xl font-bold">
          <span className="text-blue-400">C</span>
          <span className="text-green-400">B</span>
          <span className="text-yellow-400">R</span>
          <span className="text-red-400">D</span>
          <span className="text-purple-400">S</span>
        </div>
        <p  className="text-2xl font-bold">Put Your Website on Internet</p>
      </div>
      
      
    </nav>
  );
}
